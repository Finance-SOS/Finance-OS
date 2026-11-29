import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { IncomingMessage } from 'http';
import { UserModel } from './models.js';
import { isStrictObjectId } from './validators.js';

export { UserModel };

const FALLBACK_DEV_SECRET = 'fallback_default_secret_key_change_me';
const JWT_ISSUER = 'planilha-financas';
const JWT_AUDIENCE = 'planilha-financas-web';
let warnedShortSecret = false;

export interface AuthTokenPayload {
  userId: string;
  email: string;
  tokenVersion?: number;
  iat?: number;
  exp?: number;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') {
      throw new Error('JWT_SECRET environment variable is required in production.');
    }
    console.warn('⚠️ WARNING: JWT_SECRET não configurado; usando chave temporária apenas em desenvolvimento.');
    return FALLBACK_DEV_SECRET;
  }
  if (process.env.NODE_ENV === 'production' && secret.length < 32 && !warnedShortSecret) {
    warnedShortSecret = true;
    console.warn('⚠️ SECURITY WARNING: JWT_SECRET possui menos de 32 caracteres. Use uma chave aleatória forte.');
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
 * Gera um hash HMAC-SHA256 determinístico (vinculado opcionalmente ao userId) para armazenar o código OTP de recuperação sem expô-lo em texto plano no banco.
 */
export function hashResetCode(code: string, userId?: string): string {
  const input = userId ? `${userId}:${code.trim()}` : code.trim();
  return crypto
    .createHmac('sha256', getJwtSecret())
    .update(input)
    .digest('hex');
}

/**
 * Compara o código OTP informado pelo usuário contra o hash salvo em tempo constante.
 */
export function verifyResetCode(candidateCode: string, storedCode?: string, userId?: string): boolean {
  if (!candidateCode || !storedCode) return false;
  const trimmed = candidateCode.trim();
  const candidates: string[] = [];
  if (storedCode.length === 64) {
    if (userId) candidates.push(hashResetCode(trimmed, userId));
    candidates.push(hashResetCode(trimmed));
  } else {
    candidates.push(trimmed);
  }

  const storedBuf = Buffer.from(storedCode, 'utf8');
  return candidates.some((expected) => {
    const a = Buffer.from(expected, 'utf8');
    if (a.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(a, storedBuf);
  });
}

export function signAuthToken(
  payload: { userId: string; email: string; tokenVersion?: number },
  expiresIn: jwt.SignOptions['expiresIn'] = '7d'
): string {
  return jwt.sign(
    {
      userId: payload.userId,
      email: payload.email,
      tokenVersion: payload.tokenVersion ?? 0,
    },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      expiresIn,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      subject: payload.userId,
      jwtid: crypto.randomUUID(),
    }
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

    // Valida claims padrão quando presentes no token (mantém compatibilidade com tokens emitidos antes da atualização)
    if (payload.iss !== undefined && payload.iss !== JWT_ISSUER) {
      return null;
    }
    if (payload.aud !== undefined && payload.aud !== JWT_AUDIENCE) {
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
 * (revoga tokens emitidos antes de uma redefinição/alteração de senha ou logout global).
 */
export function isTokenVersionValid(
  payload: AuthTokenPayload,
  userTokenVersion?: number
): boolean {
  const dbVersion = typeof userTokenVersion === 'number' ? userTokenVersion : 0;
  const tokenVersion = typeof payload.tokenVersion === 'number' ? payload.tokenVersion : 0;
  return tokenVersion === dbVersion;
}

/**
 * Verifica no MongoDB se o usuário ainda existe, permanece autorizado e com tokenVersion vigente.
 * Garante revogação imediata de sessões em TODOS os endpoints (Express e Vercel Serverless).
 */
export async function verifyActiveSession(payload: AuthTokenPayload): Promise<boolean> {
  if (!isStrictObjectId(payload.userId)) return false;
  const userDoc = await UserModel.findById(payload.userId)
    .select('+tokenVersion email')
    .lean<{ email?: string; tokenVersion?: number }>();
  if (!userDoc || !isEmailAuthorized(userDoc.email)) return false;
  return isTokenVersionValid(payload, userDoc.tokenVersion);
}
