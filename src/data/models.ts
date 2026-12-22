import type { Model } from '../shared/types';
import { readJson } from './db';

export function listModels(): Model[] {
  return readJson<Model[]>('modelos.json', []);
}

export function findModel(id: string): Model | undefined {
  return listModels().find((m) => m.id === id);
}
