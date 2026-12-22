import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Copia los datos de prueba a una carpeta temporal y apunta DATA_DIR ahí. */
export function datosDePrueba(): { dir: string; limpiar: () => void } {
  const dir = mkdtempSync(join(tmpdir(), 'panel-lab-'));
  cpSync(join(import.meta.dirname, 'fixtures'), dir, { recursive: true });
  process.env.DATA_DIR = dir;
  return { dir, limpiar: () => rmSync(dir, { recursive: true, force: true }) };
}
