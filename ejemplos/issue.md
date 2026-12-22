# Estado del servidor local en vivo

La tarjeta "Servidor local (hrx-loom)" dice "pendiente". Queremos ver el estado real y que se actualice solo.

- Usa `GET /api/status` (ya existe): `{ online, modelos, latenciaMs }`.
- Muestra "En línea" o "Sin conexión" en un elemento con `data-testid="estado-texto"`.
- Si está en línea, muestra los modelos cargados y la latencia en ms.
- Se refresca cada 5 segundos sin recargar la página.
