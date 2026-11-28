import crypto from 'crypto';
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

/**
 * Retorna o e-mail exclusivo autorizado a acessar e modificar o banco de dados (via OWNER_EMAIL).
 * Fail-closed: retorna string vazia se não estiver configurado, bloqueando qualquer acesso.
 */
export function getOwnerEmail(): string {
  const raw = process.env.OWNER_EMAIL || '';
  return raw.trim().toLowerCase();
}

/**
 * Verifica em tempo constante se o e-mail informado corresponde ao proprietário configurado em OWNER_EMAIL.
 */
export function isOwnerEmail(email: unknown): boolean {
  const owner = getOwnerEmail();
  if (!owner || typeof email !== 'string') return false;
  const candidate = email.trim().toLowerCase();
  if (!candidate) return false;

  const ownerBuf = Buffer.from(owner, 'utf8');
  const candidateBuf = Buffer.from(candidate, 'utf8');
  if (ownerBuf.length !== candidateBuf.length) return false;
  return crypto.timingSafeEqual(ownerBuf, candidateBuf);
}

export function authenticateToken(req: IncomingMessage): any | null {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return null;

  try {
    const payload = jwt.verify(token, getJwtSecret()) as Record<string, unknown>;
    if (!isOwnerEmail(payload?.email)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
