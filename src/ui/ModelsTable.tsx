import { useModels } from '../services/lab';

export function ModelsTable() {
  const { data, error, cargando } = useModels();
  if (error) return <p className="error">No pude cargar los modelos: {error}</p>;
  return (
    <section className="tarjeta">
      <h2>Modelos</h2>
      {cargando && !data ? (
        <p className="tenue">Cargando…</p>
      ) : (
        <table data-testid="tabla-modelos">
          <thead>
            <tr>
              <th>Modelo</th>
              <th>Repositorio</th>
              <th>Cuantización</th>
              <th>Tamaño</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((m) => (
              <tr key={m.id}>
                <td>{m.nombre}</td>
                <td className="mono">{m.hfRepo}</td>
                <td>{m.cuantizacion}</td>
                <td>{m.tamanoGb} GB</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
