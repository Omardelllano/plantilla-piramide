// Librería de terceros (no se modifica): convierte el texto de métricas de loom en un objeto.
// Formato de cada línea: nombre{etiqueta="valor"} numero
export function parseMetrics(texto) {
  const salida = {};
  for (const linea of texto.split('\n')) {
    const l = linea.trim();
    if (!l || l.startsWith('#')) continue;
    const m = l.match(/^([a-zA-Z_:][\w:]*)(\{[^}]*\})?\s+(-?[\d.eE+]+)$/);
    if (!m) continue;
    const etiquetas = {};
    if (m[2]) for (const par of m[2].slice(1, -1).split(',')) {
      const [k, v] = par.split('=');
      if (k) etiquetas[k.trim()] = (v || '').replace(/"/g, '');
    }
    (salida[m[1]] = salida[m[1]] || []).push({ etiquetas, valor: Number(m[3]) });
  }
  return salida;
}
