import type { Benchmark } from '../shared/types';

/** Velocidad promedio real: total de tokens entre total de segundos, solo de corridas que terminaron bien. */
export function averageTokS(rows: Benchmark[]): number {
  const ok = rows.filter((r) => r.ok);
  const tokens = ok.reduce((s, r) => s + r.tokens, 0);
  const segundos = ok.reduce((s, r) => s + r.segundos, 0);
  return segundos === 0 ? 0 : Math.round((tokens / segundos) * 10) / 10;
}

/** La corrida más reciente (las fechas son ISO, se ordenan como texto). */
export function latestRun(rows: Benchmark[]): Benchmark {
  const ordenadas = [...rows].sort((a, b) => b.fecha.localeCompare(a.fecha));
  return ordenadas[0];
}

/** Mejor tok/s por modelo. */
export function bestByModel(rows: Benchmark[]): Record<string, number> {
  const mejor: Record<string, number> = {};
  for (const r of rows) {
    if (!r.ok) continue;
    if (mejor[r.modelId] === undefined || r.tokS > mejor[r.modelId]) mejor[r.modelId] = r.tokS;
  }
  return mejor;
}
