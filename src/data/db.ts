import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { getConfig } from '../config';

function archivo(nombre: string): string {
  return join(getConfig().dataDir, nombre);
}

export function readJson<T>(nombre: string, fallback: T): T {
  const f = archivo(nombre);
  if (!existsSync(f)) return fallback;
  return JSON.parse(readFileSync(f, 'utf8')) as T;
}

export function writeJson(nombre: string, valor: unknown): void {
  mkdirSync(getConfig().dataDir, { recursive: true });
  writeFileSync(archivo(nombre), JSON.stringify(valor, null, 2));
}

export function readText(nombre: string): string {
  const f = archivo(nombre);
  return existsSync(f) ? readFileSync(f, 'utf8') : '';
}
