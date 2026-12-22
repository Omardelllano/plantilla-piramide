import { describe, expect, it } from 'vitest';
import { averageTokS, bestByModel, latestRun } from '../../src/data/stats';
import type { Benchmark } from '../../src/shared/types';

const fila = (p: Partial<Benchmark>): Benchmark => ({
  id: 'x', modelId: 'm', fecha: '2026-12-01T00:00:00Z', tokens: 0, segundos: 1, tokS: 0, ramGb: 1, ok: true, ...p,
});

describe('estadísticas', () => {
  it('el promedio pondera por tiempo y descarta las corridas que fallaron', () => {
    const filas = [
      fila({ tokens: 1000, segundos: 10, tokS: 100 }),
      fila({ tokens: 3000, segundos: 20, tokS: 150 }),
      fila({ tokens: 500, segundos: 50, tokS: 10, ok: false }),
    ];
    // (1000 + 3000) / (10 + 20) = 133.3 · el promedio simple de tokS daría 86.7
    expect(averageTokS(filas)).toBe(133.3);
  });

  it('sin corridas buenas el promedio es 0', () => {
    expect(averageTokS([fila({ ok: false })])).toBe(0);
  });

  it('latestRun devuelve la más reciente', () => {
    const r = latestRun([fila({ id: 'a', fecha: '2026-12-01T00:00:00Z' }), fila({ id: 'b', fecha: '2026-12-09T00:00:00Z' })]);
    expect(r.id).toBe('b');
  });

  it('bestByModel guarda el mejor tok/s de cada modelo', () => {
    expect(bestByModel([fila({ modelId: 'a', tokS: 5 }), fila({ modelId: 'a', tokS: 9 }), fila({ modelId: 'b', tokS: 3, ok: false })])).toEqual({ a: 9 });
  });
});
