import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { IncomingMessage } from 'http';
import { UserModel } from './models.js';

export { UserModel };

const FALLBACK_DEV_SECRET = 'fallback_default_secret_key_change_me';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  tokenVersion?: number;
  iat?: number;
  exp?: number;
}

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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Indica se o servidor está explicitamente restrito ao modo de proprietário único
 * (opt-in via `SINGLE_OWNER_ONLY=true`). Por padrão o app opera em modo multiusuário.
 */
export function isSingleOwnerMode(): boolean {
  return String(process.env.SINGLE_OWNER_ONLY || '').trim().toLowerCase() === 'true';
}

export function isValidEmail(email: unknown): email is string {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  return trimmed.length >= 5 && trimmed.length <= 254 && EMAIL_RE.test(trimmed);
}

/**
 * Retorna o e-mail do proprietário configurado em OWNER_EMAIL (usado por scripts CLI
 * ou quando SINGLE_OWNER_ONLY=true está ativo).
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

/**
 * Valida se o e-mail tem permissão para autenticar na configuração atual
 * (qualquer e-mail válido no modo multiusuário; apenas OWNER_EMAIL quando SINGLE_OWNER_ONLY=true).
 */
export function isEmailAuthorized(email: unknown): boolean {
  if (!isValidEmail(email)) return false;
  if (isSingleOwnerMode()) {
    return isOwnerEmail(email);
  }
  return true;
}

/**
 * Gera um hash SHA-256 determinístico para armazenar o código OTP de recuperação sem expô-lo em texto plano no banco.
 */
export function hashResetCode(code: string): string {
  return crypto
    .createHmac('sha256', getJwtSecret())
    .update(code.trim())
    .digest('hex');
}

/**
 * Compara o código OTP informado pelo usuário contra o hash salvo (ou legado em texto plano de 6 dígitos) em tempo constante.
 */
export function verifyResetCode(candidateCode: string, storedCode?: string): boolean {
  if (!candidateCode || !storedCode) return false;
  const trimmed = candidateCode.trim();
  const expected = storedCode.length === 64 ? hashResetCode(trimmed) : trimmed;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(storedCode, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signAuthToken(
  payload: { userId: string; email: string; tokenVersion?: number },
  expiresIn: jwt.SignOptions['expiresIn'] = '30d'
): string {
  return jwt.sign(
    {
      userId: payload.userId,
      email: payload.email,
      tokenVersion: payload.tokenVersion ?? 0,
    },
    getJwtSecret(),
    { algorithm: 'HS256', expiresIn }
  );
}

export function extractBearerToken(req: IncomingMessage): string | null {
  const rawHeader = req.headers['authorization'];
  const authHeader = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (!authHeader || typeof authHeader !== 'string') return null;

  const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
  return match ? match[1] : null;
}

export function authenticateToken(req: IncomingMessage): AuthTokenPayload | null {
  const token = extractBearerToken(req);
  if (!token) return null;

  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
    }) as Record<string, unknown>;

    if (!payload || typeof payload.userId !== 'string' || !isEmailAuthorized(payload.email)) {
      return null;
    }

    return {
      userId: payload.userId,
      email: String(payload.email),
      tokenVersion: typeof payload.tokenVersion === 'number' ? payload.tokenVersion : 0,
      iat: typeof payload.iat === 'number' ? payload.iat : undefined,
      exp: typeof payload.exp === 'number' ? payload.exp : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Valida se o tokenVersion do JWT ainda corresponde ao registro atual do usuário no banco
 * (revoga tokens emitidos antes de uma redefinição de senha).
 */
export function isTokenVersionValid(
  payload: AuthTokenPayload,
  userTokenVersion?: number
): boolean {
  const dbVersion = typeof userTokenVersion === 'number' ? userTokenVersion : 0;
  const tokenVersion = typeof payload.tokenVersion === 'number' ? payload.tokenVersion : 0;
  return tokenVersion === dbVersion;
}
