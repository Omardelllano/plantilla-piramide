// PostToolUse: después de cada edición, pasa ESLint solo al archivo tocado.
// Si hay errores, exit 2 → Claude Code le devuelve el mensaje al agente en ese mismo momento.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const entrada = JSON.parse(readFileSync(0, 'utf8') || '{}');
const archivo = entrada.tool_input?.file_path;
if (!archivo || !/\.(ts|tsx|js|mjs)$/.test(archivo)) process.exit(0);
const r = spawnSync('npx', ['eslint', '--max-warnings', '0', archivo], { encoding: 'utf8', shell: true });
if (r.status === 0) process.exit(0);
process.stderr.write(`ESLint encontró problemas en ${archivo}. Corrige la causa (no desactives la regla):\n${r.stdout}${r.stderr}`);
process.exit(2);
