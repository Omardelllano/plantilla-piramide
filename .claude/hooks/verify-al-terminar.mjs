// Stop: cuando el agente dice "terminé", corre npm run verify.
// Si falla, exit 2 → el agente NO puede terminar y recibe el error. Máximo 3 rebotes por sesión.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MAX = 3;
const entrada = JSON.parse(readFileSync(0, 'utf8') || '{}');
const contador = `.verify/rebotes-${entrada.session_id ?? 'sesion'}.json`;
const n = existsSync(contador) ? JSON.parse(readFileSync(contador, 'utf8')).n : 0;

const r = spawnSync('npm', ['run', 'verify', '--silent'], { encoding: 'utf8', shell: true });
if (r.status === 0) process.exit(0);
if (n >= MAX) {
  // Se acabaron los rebotes: lo dejamos terminar, pero el PR queda en rojo (lo frena el pre-commit o la CI).
  process.stderr.write(`verify sigue fallando después de ${MAX} rebotes. Se detiene para revisión humana.\n`);
  process.exit(0);
}
mkdirSync('.verify', { recursive: true });
writeFileSync(contador, JSON.stringify({ n: n + 1 }));
process.stderr.write(`Rebote ${n + 1} de ${MAX}. npm run verify falló; arregla la causa real, sin tocar reglas, configuración ni tests:\n${r.stdout.slice(-4000)}`);
process.exit(2);
