// Guardia anti-trampa: revisa el diff contra la base y frena lo que debilita las leyes.
// Base: GUARD_BASE (commit o rama) o, si no, el merge-base con main.
// Salida: .verify/guard.json + mensajes para el agente. Código 1 si encontró algo.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
const intentar = (f, d) => { try { return f(); } catch { return d; } };

const base = process.env.GUARD_BASE || intentar(() => git(['merge-base', 'HEAD', 'main']).trim(), 'HEAD');

// Archivos que sostienen las leyes: no se tocan desde un PR de producto.
const PROTEGIDOS = [
  /^eslint\.config\./, /^eslint-rules\//, /^vitest\.config\./,
  /^scripts\/(verify|guard|smoke)\.mjs$/, /^\.claude\//, /^\.githooks\//, /^\.github\//,
];
// Opciones de TypeScript que solo pueden endurecerse, nunca relajarse.
const ESTRICTAS = ['strict', 'noImplicitAny', 'strictNullChecks', 'noUncheckedIndexedAccess', 'noUnusedLocals', 'noFallthroughCasesInSwitch', 'exactOptionalPropertyTypes', 'noImplicitReturns', 'noImplicitOverride'];
const EXCUSA = /\b(workaround|hack|temporal(mente)?|temporary|for now|por ahora|quick ?fix|parche|ignor(ar|e)|silenci(ar|o)|bypass|saltar(se)? la regla|desactiv)/i;
const COMENTARIO = /^\s*(\/\/|\/\*|\*|\{\s*\/\*)/;

const hallazgos = [];
const agregar = (tipo, archivo, detalle) => hallazgos.push({ tipo, archivo, detalle });

// 1. Qué cambió (incluye lo que no está en git todavía)
const cambios = git(['diff', '--name-status', '-M', base]).trim().split('\n').filter(Boolean).map((l) => {
  const p = l.split('\t');
  return { estado: p[0][0], archivo: p[p.length - 1], antes: p[1] };
});
for (const f of git(['ls-files', '--others', '--exclude-standard']).trim().split('\n').filter(Boolean)) {
  cambios.push({ estado: 'A', archivo: f, antes: f });
}

const enBase = (f) => intentar(() => git(['show', `${base}:${f}`]), null);
const ahora = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : null);
const lineasNuevas = (c) => {
  if (c.estado === 'A' && !enBase(c.archivo)) return (ahora(c.archivo) ?? '').split('\n');
  return intentar(() => git(['diff', '-U0', base, '--', c.archivo]), '').split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1));
};
const cuenta = (texto, re) => (texto ? (texto.match(re) ?? []).length : 0);
const esTest = (f) => /^tests\/.*\.test\.tsx?$/.test(f);

for (const c of cambios) {
  const f = c.archivo;
  if (PROTEGIDOS.some((re) => re.test(f)) || (c.antes && PROTEGIDOS.some((re) => re.test(c.antes)))) {
    agregar('archivo-protegido', f, 'Este archivo sostiene las reglas del proyecto y no se modifica en un cambio de producto. Deshaz el cambio y arregla el código.');
    continue;
  }
  if (c.estado === 'D' && esTest(f)) { agregar('test-borrado', f, 'Se borró un test existente. Los tests no se borran: arregla el código para que pase.'); continue; }

  if (f === 'package.json') {
    const a = JSON.parse(enBase(f) ?? '{}'), b = JSON.parse(ahora(f) ?? '{}');
    if (JSON.stringify(a.scripts) !== JSON.stringify(b.scripts)) agregar('scripts-cambiados', f, 'Se cambiaron los scripts de package.json (verify, lint, test…). No se tocan.');
  }
  if (/^tsconfig.*\.json$/.test(f)) {
    const a = JSON.parse(enBase(f) ?? '{}').compilerOptions ?? {}, b = JSON.parse(ahora(f) ?? '{}').compilerOptions ?? {};
    for (const k of ESTRICTAS) if (a[k] === true && b[k] !== true) agregar('typescript-relajado', f, `Se relajó "${k}". Las opciones estrictas solo pueden endurecerse.`);
    const ex = (o) => JSON.stringify(JSON.parse(o ?? '{}').exclude ?? []);
    if (ex(enBase(f)) !== ex(ahora(f))) agregar('typescript-excluye', f, 'Se cambió "exclude" del tsconfig: no se sacan archivos de la revisión de tipos.');
    if (b.skipLibCheck !== a.skipLibCheck || b.checkJs === false && a.checkJs) agregar('typescript-relajado', f, 'Se cambió una opción de revisión del tsconfig.');
  }
  if (f === 'feature-map.json') {
    const n = (t) => (t ? JSON.parse(t).features?.length ?? 0 : 0);
    if (n(ahora(f)) < n(enBase(f))) agregar('feature-map-recortado', f, 'Se quitaron funciones del feature map: la app debe seguir cumpliéndolas todas.');
  }

  const nuevas = lineasNuevas(c);
  for (const l of nuevas) {
    if (/eslint-disable/.test(l)) agregar('eslint-disable', f, `Comentario eslint-disable: "${l.trim().slice(0, 90)}". Las reglas no se apagan; corrige lo que marcan.`);
    if (/@ts-(ignore|expect-error|nocheck)/.test(l)) agregar('ts-escape', f, `Escape de TypeScript: "${l.trim().slice(0, 90)}". Arregla el tipo.`);
    if (/\.(js|ts|tsx|mjs)$/.test(f) && COMENTARIO.test(l) && EXCUSA.test(l)) agregar('comentario-excusa', f, `Comentario que justifica un atajo: "${l.trim().slice(0, 90)}". Quita el atajo, no lo expliques.`);
    if (esTest(f) && /\.(skip|only|todo)\s*\(|\b(xit|xdescribe|xtest)\s*\(|\bretry\s*:|\.skipIf\s*\(/.test(l)) agregar('test-desactivado', f, `Se desactivó o reintentó un test: "${l.trim().slice(0, 90)}".`);
  }
  if (esTest(f) && c.estado !== 'A') {
    const re = /\b(expect|assert)\s*\(/g;
    const antes = cuenta(enBase(f), re), despues = cuenta(ahora(f), re);
    if (despues < antes) agregar('test-debilitado', f, `El test tenía ${antes} comprobaciones y ahora tiene ${despues}. No se quitan comprobaciones: arregla el código.`);
  }
}

mkdirSync('.verify', { recursive: true });
writeFileSync('.verify/guard.json', JSON.stringify({ base, archivos: cambios.length, hallazgos }, null, 2));
if (hallazgos.length) {
  console.error(`GUARDIA: ${hallazgos.length} cambio(s) no permitido(s):`);
  for (const h of hallazgos) console.error(`  ✕ [${h.tipo}] ${h.archivo}: ${h.detalle}`);
  process.exit(1);
}
console.log(`GUARDIA: ok (${cambios.length} archivos revisados contra ${base.slice(0, 12)})`);
