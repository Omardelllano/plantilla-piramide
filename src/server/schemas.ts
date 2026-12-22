import { z } from 'zod';

/** Parámetros de ruta /api/models/:id. Toda entrada (body, params, query) pasa por un esquema así. */
export const ModelIdParams = z.object({ id: z.string().min(1).max(80) });
