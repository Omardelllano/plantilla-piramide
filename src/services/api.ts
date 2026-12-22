// Cliente de la API. El navegador siempre habla con rutas relativas (/api/...).
const BASE = '/api';

export async function getJson<T>(ruta: string): Promise<T> {
  const r = await fetch(BASE + ruta);
  if (!r.ok) throw new Error(`Error ${r.status} en ${ruta}`);
  return (await r.json()) as T;
}

export async function getText(ruta: string): Promise<string> {
  const r = await fetch(BASE + ruta);
  if (!r.ok) throw new Error(`Error ${r.status} en ${ruta}`);
  return r.text();
}

export async function sendJson<T>(
  metodo: 'POST' | 'PUT' | 'DELETE',
  ruta: string,
  cuerpo?: unknown,
  encabezados: Record<string, string> = {},
): Promise<T> {
  const r = await fetch(BASE + ruta, {
    method: metodo,
    headers: { 'content-type': 'application/json', ...encabezados },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new Error(`Error ${r.status} en ${ruta}`);
  return (r.status === 204 ? undefined : await r.json()) as T;
}
