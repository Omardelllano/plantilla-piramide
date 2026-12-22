import { describe, expect, it } from 'vitest';
import { benchmarksToCsv, CSV_HEADER, parseCsvLine } from '../../src/data/csv';

describe('CSV', () => {
  it('usa el nombre del modelo y marca si terminó', () => {
    const csv = benchmarksToCsv(
      [{ id: '1', modelId: 'q', fecha: '2026-12-01', tokens: 10, segundos: 1, tokS: 10, ramGb: 2, ok: true }],
      [{ id: 'q', nombre: 'Qwen', hfRepo: 'r', cuantizacion: 'Q4', tamanoGb: 1 }],
    );
    expect(csv).toBe(`${CSV_HEADER}\nQwen,2026-12-01,10,2,si`);
  });

  it('lee una línea de vuelta', () => {
    expect(parseCsvLine('Qwen,2026-12-01,10,2,si')).toEqual({ modelo: 'Qwen', tokS: 10 });
  });
});
