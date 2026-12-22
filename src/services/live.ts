import { useSyncExternalStore } from 'react';

export interface Snapshot<T> {
  data: T | undefined;
  error: string | null;
  cargando: boolean;
}

export interface Resource<T> {
  subscribe: (avisar: () => void) => () => void;
  getSnapshot: () => Snapshot<T>;
  refresh: () => Promise<void>;
}

/**
 * Un recurso remoto: carga al primer suscriptor y, si hay intervalMs, se refresca solo (polling)
 * mientras alguien lo esté mirando. Sin useEffect: el ciclo de vida lo maneja subscribe().
 */
export function createResource<T>(loader: () => Promise<T>, intervalMs?: number): Resource<T> {
  let snapshot: Snapshot<T> = { data: undefined, error: null, cargando: true };
  const oyentes = new Set<() => void>();
  let timer: ReturnType<typeof setInterval> | null = null;

  const refresh = async (): Promise<void> => {
    try {
      const data = await loader();
      snapshot = { data, error: null, cargando: false };
    } catch (e) {
      snapshot = { data: snapshot.data, error: e instanceof Error ? e.message : String(e), cargando: false };
    }
    oyentes.forEach((o) => o());
  };

  const subscribe = (avisar: () => void): (() => void) => {
    oyentes.add(avisar);
    if (oyentes.size === 1) {
      void refresh();
      if (intervalMs) timer = setInterval(() => void refresh(), intervalMs);
    }
    return () => {
      oyentes.delete(avisar);
      if (oyentes.size === 0 && timer) {
        clearInterval(timer);
        timer = null;
      }
    };
  };

  return { subscribe, getSnapshot: () => snapshot, refresh };
}

const recursos = new Map<string, Resource<unknown>>();

/**
 * La forma de traer datos remotos en ui/: caché por clave y polling opcional.
 *   const estado = useResource('status', () => getJson<ServerStatus>('/status'), { intervalMs: 5000 });
 */
export function useResource<T>(key: string, loader: () => Promise<T>, opciones: { intervalMs?: number } = {}): Snapshot<T> {
  let r = recursos.get(key) as Resource<T> | undefined;
  if (!r) {
    r = createResource(loader, opciones.intervalMs);
    recursos.set(key, r as Resource<unknown>);
  }
  return useSyncExternalStore(r.subscribe, r.getSnapshot);
}

/** Vuelve a cargar un recurso (por ejemplo, después de un POST). */
export async function refreshResource(key: string): Promise<void> {
  await recursos.get(key)?.refresh();
}
