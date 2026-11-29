import type { Request, Response, NextFunction } from 'express';
import { authenticateToken as verifyAuthHeader, type AuthTokenPayload } from '../../api/_lib/auth.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

export const authenticateToken = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const payload = verifyAuthHeader(req);
  if (!payload) {
    return res.status(401).json({ error: 'Não autorizado ou sessão expirada.' });
  }
  req.user = payload;
  next();
};
