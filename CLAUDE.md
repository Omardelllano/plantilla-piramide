# Panel de mi lab de IA local

App React + Vite (cliente) y Express + Zod (API), en TypeScript estricto.

## Mapa
- `src/ui/`: componentes de React. Solo hablan con `services/`.
- `src/services/`: cliente de la API (`api.ts`), datos remotos y en vivo (`live.ts` → `useResource`), estado en la URL (`url.ts` → `useSearchParam`) y hooks del panel (`lab.ts`).
- `src/data/`: lectura y escritura de los JSON de `datos/`, cálculos (`stats.ts`) y CSV (`csv.ts`). Solo lo usa el servidor.
- `src/server/`: rutas de Express (`app.ts`), esquemas Zod (`schemas.ts`), permisos (`auth.ts`).
- `src/config.ts`: URLs y secretos, leídos de variables de entorno.
- `src/shared/types.ts`: tipos compartidos.
- `tests/`: tests de contrato (Vitest). `feature-map.json`: funciones de la app que se prueban con la app corriendo.

## Comandos
- `npm run dev` levanta la API y la app.
- `npm run verify` revisa todo: guardia, tipos, lint, tests y la app corriendo. **Tiene que pasar antes de terminar.** Si falla, el mensaje dice qué arreglar.
