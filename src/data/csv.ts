import type { Benchmark, Model } from '../shared/types';

export const CSV_HEADER = 'modelo,fecha,tok_s,ram_gb,ok';

export function benchmarksToCsv(rows: Benchmark[], models: Model[]): string {
  const porId: Record<string, Model> = Object.fromEntries(models.map((m) => [m.id, m]));
  const lineas = rows.map((r) => {
    const nombre = r.modelId in porId ? porId[r.modelId].nombre : r.modelId;
    return [nombre, r.fecha, r.tokS, r.ramGb, r.ok ? 'si' : 'no'].join(',');
  });
  return [CSV_HEADER, ...lineas].join('\n');
}

export function parseCsvLine(linea: string): { modelo: string; tokS: number } {
  const partes = linea.split(',');
  const modelo: string = partes[0];
  return { modelo, tokS: Number(partes[2]) };
}
