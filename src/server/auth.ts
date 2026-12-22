import type { NextFunction, Request, Response } from 'express';
import { getConfig } from '../config';

/** Solo deja pasar si el encabezado x-lab-token coincide con LAB_ADMIN_TOKEN. */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const esperado = getConfig().adminToken;
  if (!esperado || req.get('x-lab-token') !== esperado) {
    res.status(403).json({ error: 'Se necesita permiso de administrador' });
    return;
  }
  next();
}
