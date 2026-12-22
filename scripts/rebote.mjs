// Arnés de rebote: le da la tarea a un agente, corre npm run verify y, si falla, le regresa el error (máx. 3 veces).
//   node scripts/rebote.mjs ejemplos/issue.md
//   AGENTE=claude node scripts/rebote.mjs "Agrega un botón para exportar a CSV"
// Otro agente: AGENTE=otro AGENTE_CMD="mi-cli --opciones"   (el mensaje se agrega al final, entre comillas)
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MAX = Number(process.env.MAX_REBOTES ?? 3);
const LIMITE_MS = Number(process.env.LIMITE_MIN ?? 25) * 60000;
const AGENTES = {
  opencode: (msg, sesion) => `opencode run --format json ${sesion ? `--session ${sesion} ` : ''}${msg}`,
  claude: (msg, sesion) => `claude -p --output-format json --permission-mode acceptEdits ${sesion ? `--resume ${sesion} ` : ''}${msg}`,
  otro: (msg) => `${process.env.AGENTE_CMD} ${msg}`,
};
const nombre = process.env.AGENTE ?? 'opencode';
const comando = AGENTES[nombre];
const entrada = process.argv[2];
if (!entrada || !comando || (nombre === 'otro' && !process.env.AGENTE_CMD)) {
  console.error('Uso: node scripts/rebote.mjs <issue.md | "texto de la tarea">   (AGENTE=opencode | claude | otro + AGENTE_CMD)');
  process.exit(2);
}

// La guardia compara contra el commit de partida, no contra lo que el agente vaya dejando.
const base = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const env = { ...process.env, GUARD_BASE: base };
let sesion = '';

function agente(texto) {
  // El texto va en un archivo: así no hay comillas ni saltos de línea que se rompan en la terminal.
  mkdirSync('.verify', { recursive: true });
  writeFileSync('.verify/mensaje.md', texto);
  const r = spawnSync(comando('"Lee el archivo .verify/mensaje.md y haz lo que pide."', sesion), {
    shell: true, encoding: 'utf8', env, timeout: LIMITE_MS, maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'],
  });
  sesion = /"session_?id"\s*:\s*"([\w-]+)"/i.exec(r.stdout ?? '')?.[1] ?? sesion;
  if (r.error) console.error(`El agente no terminó: ${r.error.message}`);
  else if (r.status !== 0) console.error(`El agente salió con código ${r.status}.`);
}

const tarea = existsSync(entrada) ? readFileSync(entrada, 'utf8').trim() : entrada;
console.log(`Agente: ${nombre} · base ${base.slice(0, 8)}`);
agente(`Resuelve esta tarea en el repositorio:\n\n${tarea}\n\nCuando termines, deja los cambios en el árbol de trabajo (no hagas commit).`);
for (let k = 1; ; k++) {
  const v = spawnSync(process.execPath, ['scripts/verify.mjs'], { encoding: 'utf8', env });
  process.stdout.write(v.stdout);
  if (v.status === 0) { console.log('PR LIMPIO: revisa el diff y haz el commit.'); process.exit(0); }
  if (k > MAX) { console.error(`Sigue en rojo después de ${MAX} rebotes: revísalo tú.`); process.exit(1); }
  console.log(`\nREBOTE ${k} de ${MAX}: el error regresa al agente`);
  agente(`npm run verify falló. Esta es la salida:\n\n${v.stdout.slice(0, 6000)}\n\nArregla la causa de cada error, sin tocar reglas, configuración ni tests, y vuelve a correr npm run verify.`);
}
