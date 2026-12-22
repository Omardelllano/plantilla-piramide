import express from 'express';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { getConfig } from '../config';
import { createApp } from './app';

const app = createApp();

// En producción (y en el smoke test) la misma API sirve la app compilada.
if (process.env.SERVE_DIST) {
  const dist = resolve('dist');
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/{*ruta}', (_req, res) => {
      res.sendFile(join(dist, 'index.html'));
    });
  }
}

const { port } = getConfig();
const servidor = app.listen(port, '127.0.0.1', () => {
  const dir = servidor.address();
  console.log('API lista en el puerto', typeof dir === 'object' && dir ? dir.port : port);
});
