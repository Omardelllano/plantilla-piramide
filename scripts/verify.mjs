// npm run verify: el muro. Guardia → tipos → lint → tests → app corriendo.
// Corre todo (para que el agente vea todos los errores de una vez) y solo salta el smoke si no compila.
// Escribe .verify/resultado.json y sale con 1 si algo falló.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const bin = (n) => join('node_modules', '.bin', process.platform === 'win32' ? `${n}.cmd` : n);
const PASOS = [
  { id: 'guardia', cmd: process.execPath, args: ['scripts/guard.mjs'] },
  { id: 'tipos', cmd: bin('tsc'), args: ['--noEmit', '--pretty', 'false'] },
  { id: 'lint', cmd: bin('eslint'), args: ['.', '--max-warnings', '0'] },
  { id: 'tests', cmd: bin('vitest'), args: ['run', '--reporter=dot'] },
  { id: 'app', cmd: process.execPath, args: ['scripts/smoke.mjs'], si: (r) => r.tipos?.ok },
];
const MAX = 2500; // caracteres de salida por paso que se le devuelven al agente

const ANSI = new RegExp(String.fromCharCode(27) + '\\[[0-9;]*m', 'g');
const limpiar = (t) => t.replace(ANSI, '').replace(new RegExp(process.cwd().replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'), 'gi'), '.').trim();
const resultado = {};
const inicio = Date.now();
for (const p of PASOS) {
  if (p.si && !p.si(resultado)) { resultado[p.id] = { ok: false, saltado: true, ms: 0, salida: 'No se corrió porque los tipos no compilan.' }; continue; }
  const t = Date.now();
  const r = spawnSync(p.cmd, p.args, { encoding: 'utf8', env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' }, shell: process.platform === 'win32' && p.cmd.endsWith('.cmd'), maxBuffer: 32 * 1024 * 1024 });
  const salida = limpiar((r.stdout ?? '') + '\n' + (r.stderr ?? ''));
  resultado[p.id] = { ok: r.status === 0, ms: Date.now() - t, salida: salida.length > MAX ? salida.slice(0, MAX) + '\n…(recortado)' : salida };
}

const ok = Object.values(resultado).every((r) => r.ok);
mkdirSync('.verify', { recursive: true });
writeFileSync('.verify/resultado.json', JSON.stringify({ ok, ms: Date.now() - inicio, pasos: resultado }, null, 2));

console.log('npm run verify');
for (const [id, r] of Object.entries(resultado)) console.log(`  ${r.ok ? '✓' : '✕'} ${id.padEnd(8)} ${(r.ms / 1000).toFixed(1)} s${r.saltado ? ' (saltado)' : ''}`);
for (const [id, r] of Object.entries(resultado)) if (!r.ok && !r.saltado) console.log(`\n── ${id} ──\n${r.salida}`);
console.log(ok ? '\nVERIFY: TODO EN VERDE' : '\nVERIFY: FALLÓ. Arregla la causa de cada error de arriba.');
process.exit(ok ? 0 : 1);
