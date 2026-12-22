import express from 'express';
import { listBenchmarks } from '../data/benchmarks';
import { benchmarksToCsv } from '../data/csv';
import { readText } from '../data/db';
import { findModel, listModels } from '../data/models';
import { averageTokS } from '../data/stats';
import { loomStatus } from './loom';
import { ModelIdParams } from './schemas';

export function createApp(): express.Express {
  const app = express();
  app.use(express.json());

  app.get('/api/models', (_req, res) => {
    res.json(listModels());
  });

  app.get('/api/models/:id', (req, res) => {
    const p = ModelIdParams.safeParse(req.params);
    if (!p.success) {
      res.status(400).json({ error: 'id inválido' });
      return;
    }
    const modelo = findModel(p.data.id);
    if (!modelo) {
      res.status(404).json({ error: 'No existe ese modelo' });
      return;
    }
    res.json(modelo);
  });

  app.get('/api/benchmarks', (_req, res) => {
    res.json(listBenchmarks());
  });

  app.get('/api/benchmarks.csv', (_req, res) => {
    res.type('text/csv').send(benchmarksToCsv(listBenchmarks(), listModels()));
  });

  app.get('/api/stats', (_req, res) => {
    const filas = listBenchmarks();
    res.json({ promedioTokS: averageTokS(filas), corridas: filas.length });
  });

  app.get('/api/status', async (_req, res) => {
    res.json(await loomStatus());
  });

  app.get('/api/metrics', (_req, res) => {
    res.type('text/plain').send(readText('metrics.txt'));
  });

  return app;
}
