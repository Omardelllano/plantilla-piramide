// Proxy de tokens: tu agente → este proxy (8081) → tu servidor local compatible con OpenAI (8080).
//   node extras/proxy-tokens.mjs        y en tu agente pon baseURL http://127.0.0.1:8081/v1
// Guarda en .verify/tokens.jsonl, por request: tokens procesados, en caché y generados, tiempo y si el turno fue de verificación.
// Variables: PROXY_PUERTO, MODELO_PUERTO, y TEMP_MODELO / TOP_P si quieres fijarlas (en la prueba del video: 0.6 y 0.95).
import http from 'node:http';
import { appendFileSync, mkdirSync } from 'node:fs';

const DESTINO = { host: '127.0.0.1', port: Number(process.env.MODELO_PUERTO ?? 8080) };
const PUERTO = Number(process.env.PROXY_PUERTO ?? 8081);
const REVISION = /(vitest|npm\s+(run\s+)?(test|verify|lint|typecheck|smoke)|\btsc\b|eslint|scripts[\\/](verify|smoke|guard))/i;

function clasificar(cuerpo) {
  const msgs = Array.isArray(cuerpo?.messages) ? cuerpo.messages : [];
  // el último mensaje del asistente con herramientas: ¿qué comando corrió?
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    if (m.role === 'user') break; // turno nuevo del usuario (o rebote): no es verificación propia
    if (m.role === 'assistant' && Array.isArray(m.tool_calls) && m.tool_calls.length) {
      const cmds = m.tool_calls.map((t) => {
        try { const a = JSON.parse(t.function?.arguments ?? '{}'); return String(a.command ?? a.cmd ?? ''); } catch { return ''; }
      }).join(' ; ');
      return { clase: REVISION.test(cmds) ? 'verificacion' : 'escritura', comando: cmds.slice(0, 200) };
    }
  }
  return { clase: 'escritura', comando: '' };
}

http.createServer((req, res) => {
  const trozos = [];
  req.on('data', (d) => trozos.push(d));
  req.on('end', () => {
    let datos = Buffer.concat(trozos);
    const t0 = Date.now();
    let info = null;
    if (req.method === 'POST' && req.url.includes('/chat/completions') && datos.length) {
      try {
        const cuerpo = JSON.parse(datos.toString('utf8'));
        if (process.env.TEMP_MODELO) cuerpo.temperature = Number(process.env.TEMP_MODELO);
        if (process.env.TOP_P) cuerpo.top_p = Number(process.env.TOP_P);
        if (cuerpo.stream) cuerpo.stream_options = { ...(cuerpo.stream_options ?? {}), include_usage: true };
        info = { ...clasificar(cuerpo), mensajes: cuerpo.messages?.length ?? 0, herramientas: cuerpo.tools?.length ?? 0 };
        datos = Buffer.from(JSON.stringify(cuerpo), 'utf8');
      } catch { /* se reenvía tal cual */ }
    }
    const cab = { ...req.headers, host: `${DESTINO.host}:${DESTINO.port}`, 'content-length': datos.length };
    const p = http.request({ ...DESTINO, method: req.method, path: req.url, headers: cab }, (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      let cola = '';
      let usage = null;
      r.on('data', (c) => {
        res.write(c);
        if (!info) return;
        cola += c.toString('utf8');
        const partes = cola.split('\n');
        cola = partes.pop() ?? '';
        for (const l of partes) {
          if (!l.startsWith('data:') || !l.includes('"usage"')) continue;
          try { const j = JSON.parse(l.slice(5)); if (j.usage) usage = j.usage; } catch { /* ignore */ }
        }
      });
      r.on('end', () => {
        res.end();
        if (!info) return;
        if (!usage && cola.trim().startsWith('{')) { try { usage = JSON.parse(cola).usage ?? null; } catch { /* */ } }
        const fila = {
          t: new Date(t0).toISOString(), ms: Date.now() - t0, clase: info.clase,
          procesados: usage?.prompt_tokens ?? null, cache: usage?.prompt_tokens_details?.cached_tokens ?? null,
          generados: usage?.completion_tokens ?? null, mensajes: info.mensajes, comando: info.comando,
        };
        mkdirSync('.verify', { recursive: true });
        appendFileSync('.verify/tokens.jsonl', JSON.stringify(fila) + '\n');
      });
    });
    p.on('error', (e) => { res.writeHead(502); res.end(String(e)); });
    p.end(datos);
  });
}).listen(PUERTO, '127.0.0.1', () => console.log('proxy de tokens en 127.0.0.1:' + PUERTO));
