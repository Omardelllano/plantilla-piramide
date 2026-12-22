// npm run dev: API (tsx en modo watch) + Vite, en paralelo.
import { spawn } from 'node:child_process';
const opc = { stdio: 'inherit', shell: true };
const hijos = [spawn('npx tsx watch src/server/main.ts', opc), spawn('npx vite', opc)];
const salir = () => { hijos.forEach((h) => h.kill()); process.exit(); };
process.on('SIGINT', salir);
process.on('SIGTERM', salir);
