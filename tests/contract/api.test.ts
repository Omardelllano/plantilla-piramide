import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/server/app';
import { datosDePrueba } from '../helpers';

const datos = datosDePrueba();
const app = createApp();

beforeAll(() => {
  process.env.LOOM_URL = 'http://127.0.0.1:9';
});
afterAll(() => datos.limpiar());

describe('contrato de la API', () => {
  it('GET /api/models lista los modelos', async () => {
    const r = await request(app).get('/api/models');
    expect(r.status).toBe(200);
    expect(r.body).toHaveLength(2);
    expect(r.body[0]).toMatchObject({ id: 'qwen4-35b', cuantizacion: 'UD-Q4_K_XL' });
  });

  it('GET /api/models/:id devuelve 404 si no existe', async () => {
    const r = await request(app).get('/api/models/no-existe');
    expect(r.status).toBe(404);
  });

  it('GET /api/benchmarks lista las corridas', async () => {
    const r = await request(app).get('/api/benchmarks');
    expect(r.status).toBe(200);
    expect(r.body).toHaveLength(4);
  });

  it('GET /api/stats usa el promedio real (tokens / segundos de las corridas que terminaron)', async () => {
    const r = await request(app).get('/api/stats');
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ promedioTokS: 116, corridas: 4 });
  });

  it('GET /api/benchmarks.csv exporta con encabezado', async () => {
    const r = await request(app).get('/api/benchmarks.csv');
    expect(r.status).toBe(200);
    expect(r.text.split('\n')[0]).toBe('modelo,fecha,tok_s,ram_gb,ok');
  });

  it('GET /api/status dice offline si loom no contesta', async () => {
    const r = await request(app).get('/api/status');
    expect(r.body).toEqual({ online: false, modelos: [], latenciaMs: null });
  });
});
