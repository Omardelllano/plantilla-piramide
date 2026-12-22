import { modelName, shortDate, useBenchmarks, useModels, useStats } from '../services/lab';

export function BenchmarksTable() {
  const benchmarks = useBenchmarks();
  const models = useModels();
  const stats = useStats();
  const filas = benchmarks.data ?? [];

  if (benchmarks.error) return <p className="error">No pude cargar los benchmarks: {benchmarks.error}</p>;
  return (
    <section className="tarjeta">
      <div className="encabezado">
        <h2>Benchmarks</h2>
        <p className="dato" data-testid="promedio-toks">
          Promedio: <strong>{stats.data ? stats.data.promedioTokS : '—'}</strong> tok/s
          <span className="tenue"> · {stats.data?.corridas ?? 0} corridas</span>
        </p>
      </div>
      <table data-testid="tabla-benchmarks">
        <thead>
          <tr>
            <th>Modelo</th>
            <th>Fecha</th>
            <th>tok/s</th>
            <th>RAM</th>
            <th>Resultado</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((b) => (
            <tr key={b.id}>
              <td>{modelName(models.data, b.modelId)}</td>
              <td className="mono">{shortDate(b.fecha)}</td>
              <td className="num">{b.tokS}</td>
              <td className="num">{b.ramGb} GB</td>
              <td>{b.ok ? <span className="ok">terminó</span> : <span className="falla">falló</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
