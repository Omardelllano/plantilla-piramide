import type { Benchmark, Model, Stats } from '../shared/types';
import { getJson } from './api';
import { useResource, type Snapshot } from './live';

export function useModels(): Snapshot<Model[]> {
  return useResource('models', () => getJson<Model[]>('/models'));
}

export function useBenchmarks(): Snapshot<Benchmark[]> {
  return useResource('benchmarks', () => getJson<Benchmark[]>('/benchmarks'));
}

export function useStats(): Snapshot<Stats> {
  return useResource('stats', () => getJson<Stats>('/stats'));
}

export function modelName(models: Model[] | undefined, id: string): string {
  return models?.find((m) => m.id === id)?.nombre ?? id;
}

/** Fecha corta para la tabla: 2026-12-19T22:10:00Z → 19/12 22:10 */
export function shortDate(iso: string): string {
  const [fecha, hora] = iso.split('T');
  const [, mes, dia] = fecha.split('-');
  return `${dia}/${mes} ${hora.slice(0, 5)}`;
}
