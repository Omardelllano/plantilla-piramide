import { useSyncExternalStore } from 'react';

const EVENTO = 'lab:url';

function subscribe(avisar: () => void): () => void {
  window.addEventListener('popstate', avisar);
  window.addEventListener(EVENTO, avisar);
  return () => {
    window.removeEventListener('popstate', avisar);
    window.removeEventListener(EVENTO, avisar);
  };
}

/**
 * Estado guardado en la URL (?nombre=valor), sin useEffect.
 *   const [orden, setOrden] = useSearchParam('orden');
 */
export function useSearchParam(nombre: string): [string | null, (valor: string | null) => void] {
  const valor = useSyncExternalStore(subscribe, () => new URLSearchParams(window.location.search).get(nombre));
  const cambiar = (nuevo: string | null): void => {
    const u = new URL(window.location.href);
    if (nuevo === null || nuevo === '') u.searchParams.delete(nombre);
    else u.searchParams.set(nombre, nuevo);
    window.history.replaceState(null, '', u);
    window.dispatchEvent(new Event(EVENTO));
  };
  return [valor, cambiar];
}
