import jwt from 'jsonwebtoken';
import type { IncomingMessage } from 'http';
import { UserModel } from './models.js';

export { UserModel };

const FALLBACK_DEV_SECRET = 'fallback_default_secret_key_change_me';

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') {
      throw new Error('JWT_SECRET environment variable is required in production.');
    }
    console.warn('⚠️ WARNING: JWT_SECRET não configurado; usando chave temporária apenas em desenvolvimento.');
    return FALLBACK_DEV_SECRET;
  }
  return secret;
}

export function authenticateToken(req: IncomingMessage): any | null {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return null;

  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}
