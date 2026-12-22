import { BenchmarksTable } from './BenchmarksTable';
import { ModelsTable } from './ModelsTable';
import { ServerStatus } from './ServerStatus';

export function App() {
  return (
    <main>
      <header>
        <h1>Panel de mi lab de IA local</h1>
        <p className="tenue">Modelos, velocidad y memoria de lo que corre en mi laptop</p>
      </header>
      <ServerStatus />
      <BenchmarksTable />
      <ModelsTable />
      <footer className="tenue">Datos de ejemplo · plantilla de la pirámide invertida</footer>
    </main>
  );
}
