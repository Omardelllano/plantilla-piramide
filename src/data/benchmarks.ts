import { randomUUID } from 'node:crypto';
import type { Benchmark } from '../shared/types';
import { readJson, writeJson } from './db';

const ARCHIVO = 'benchmarks.json';

export function listBenchmarks(): Benchmark[] {
  return readJson<Benchmark[]>(ARCHIVO, []);
}

export function addBenchmark(nuevo: Omit<Benchmark, 'id'>): Benchmark {
  const fila: Benchmark = { id: randomUUID(), ...nuevo };
  writeJson(ARCHIVO, [...listBenchmarks(), fila]);
  return fila;
}

export function removeBenchmark(id: string): boolean {
  const antes = listBenchmarks();
  const despues = antes.filter((b) => b.id !== id);
  if (despues.length === antes.length) return false;
  writeJson(ARCHIVO, despues);
  return true;
}
