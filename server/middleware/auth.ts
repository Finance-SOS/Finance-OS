import type { Request, Response, NextFunction } from 'express';
import {
  authenticateToken as verifyAuthHeader,
  verifyActiveSession,
  type AuthTokenPayload,
} from '../../api/_lib/auth.js';
import { connectDB } from '../../api/_lib/db.js';
import { safeLogSecurityEvent } from '../../api/_lib/logger.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const payload = verifyAuthHeader(req);
  if (!payload) {
    return res.status(401).json({ error: 'Não autorizado ou sessão expirada.' });
  }

  const connected = await connectDB();
  if (!connected) {
    return res.status(503).json({ error: 'Database not connected' });
  }

  const active = await verifyActiveSession(payload);
  if (!active) {
    safeLogSecurityEvent('auth.token_rejected', {
      userId: payload.userId,
      path: req.path,
    });
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  req.user = payload;
  next();
};
