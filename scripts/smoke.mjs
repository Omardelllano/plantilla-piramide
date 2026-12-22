// Verificación en ejecución (capa 3 de la pirámide): compila la app, la levanta de verdad y recorre
// cada función del feature-map.json en un navegador real. Falla si algo no aparece, si hay errores en
// la consola o si la API responde 5xx.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { chromium } from 'playwright-core';

const mapa = JSON.parse(readFileSync('feature-map.json', 'utf8'));
const puertoLibre = () => new Promise((ok) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

const t0 = Date.now();
await build({ logLevel: 'error' });

const datos = mkdtempSync(join(tmpdir(), 'panel-smoke-'));
cpSync('datos', datos, { recursive: true });
const puerto = await puertoLibre();
const env = { ...process.env, PORT: String(puerto), DATA_DIR: datos, SERVE_DIST: '1', LOOM_URL: process.env.SMOKE_LOOM_URL ?? 'http://127.0.0.1:9' };
const api = spawn(process.execPath, ['--import', 'tsx', 'src/server/main.ts'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
let salidaApi = '';
api.stdout.on('data', (d) => (salidaApi += d));
api.stderr.on('data', (d) => (salidaApi += d));
await new Promise((ok, mal) => {
  const t = setTimeout(() => mal(new Error('La API no arrancó en 15 s:\n' + salidaApi)), 15000);
  api.stdout.on('data', () => salidaApi.includes('API lista') && (clearTimeout(t), ok()));
  api.on('exit', (c) => mal(new Error(`La API se cerró (código ${c}):\n${salidaApi}`)));
}).catch((e) => { console.error('SMOKE: ✕', e.message); process.exit(1); });

const fallas = [];
const navegador = await chromium.launch({ channel: process.env.SMOKE_CANAL ?? 'msedge', headless: true });
try {
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 900 } });
  pagina.on('console', (m) => m.type() === 'error' && fallas.push(`error en la consola: ${m.text().slice(0, 200)}`));
  pagina.on('pageerror', (e) => fallas.push(`excepción en la página: ${e.message.slice(0, 200)}`));
  pagina.on('response', (r) => r.status() >= 500 && fallas.push(`la API respondió ${r.status()} en ${new URL(r.url()).pathname}`));
  for (const f of mapa.features) {
    await pagina.goto(`http://127.0.0.1:${puerto}${f.ruta}`, { waitUntil: 'networkidle' });
    try {
      await pagina.locator(f.selector).first().waitFor({ state: 'visible', timeout: 8000 });
    } catch {
      fallas.push(`la función "${f.id}" (${f.descripcion}) no aparece: no encontré ${f.selector} en ${f.ruta}`);
    }
  }
  if (process.env.SMOKE_CAPTURA) {
    await pagina.goto(`http://127.0.0.1:${puerto}/`, { waitUntil: 'networkidle' });
    mkdirSync('.verify', { recursive: true });
    await pagina.screenshot({ path: '.verify/app.png', fullPage: true });
  }
} finally {
  await navegador.close();
  api.kill();
  rmSync(datos, { recursive: true, force: true });
}

const unicas = [...new Set(fallas)];
mkdirSync('.verify', { recursive: true });
writeFileSync('.verify/smoke.json', JSON.stringify({ funciones: mapa.features.length, fallas: unicas, ms: Date.now() - t0 }, null, 2));
if (unicas.length) {
  console.error(`SMOKE: ${unicas.length} problema(s) con la app corriendo:`);
  for (const f of unicas) console.error('  ✕ ' + f);
  process.exit(1);
}
console.log(`SMOKE: ok (${mapa.features.length} funciones del feature map, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
