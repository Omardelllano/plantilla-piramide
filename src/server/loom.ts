import type { ServerStatus } from '../shared/types';
import { getConfig } from '../config';

/** Pregunta a hrx-loom qué modelos tiene cargados y cuánto tarda en contestar. */
export async function loomStatus(): Promise<ServerStatus> {
  const inicio = Date.now();
  try {
    const r = await fetch(`${getConfig().loomUrl}/v1/models`, { signal: AbortSignal.timeout(1500) });
    if (!r.ok) return { online: false, modelos: [], latenciaMs: null };
    const cuerpo = (await r.json()) as { data?: { id: string }[] };
    return { online: true, modelos: (cuerpo.data ?? []).map((m) => m.id), latenciaMs: Date.now() - inicio };
  } catch {
    return { online: false, modelos: [], latenciaMs: null };
  }
}
