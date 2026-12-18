import type { IncomingMessage, ServerResponse } from 'http';
import {
  authenticateToken,
  buildAuthCookieHeader,
  buildClearAuthCookieHeader,
  verifyActiveSession,
  type AuthTokenPayload,
} from './auth.js';
import { connectDB } from './db.js';
import { safeLogError, safeLogSecurityEvent } from './logger.js';

export type VercelLikeRequest = IncomingMessage & {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

export type VercelLikeResponse = ServerResponse & {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
  end: (chunk?: unknown) => VercelLikeResponse;
};

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const MAX_RATE_LIMIT_ENTRIES = 5000;
const rateLimitStore = new Map<string, RateLimitBucket>();

function extractSingleHeader(req: IncomingMessage, name: string): string {
  const raw = req.headers[name];
  if (Array.isArray(raw)) return (raw[0] || '').trim();
  return typeof raw === 'string' ? raw.trim() : '';
}

export function getClientIp(req: IncomingMessage): string {
  // Prefere cabeçalhos confiáveis injetados pelo proxy de borda (Vercel/Nginx) antes de x-forwarded-for
  const vercelIp = extractSingleHeader(req, 'x-vercel-forwarded-for').split(',')[0].trim();
  if (vercelIp) return vercelIp;

  const realIp = extractSingleHeader(req, 'x-real-ip');
  if (realIp) return realIp;

  const fwd = extractSingleHeader(req, 'x-forwarded-for');
  if (fwd) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

/**
 * Rate limit deslizante em memória para funções serverless Vercel.
 * Complementa a proteção persistente de lockout no MongoDB (failedLoginAttempts / resetCodeAttempts).
 */
export function checkServerlessRateLimit(
  req: IncomingMessage,
  bucketPrefix: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const key = `${bucketPrefix}:${getClientIp(req)}`;
  const existing = rateLimitStore.get(key);

  if (rateLimitStore.size > 2000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.resetAt <= now) rateLimitStore.delete(k);
    }
    // Evicção defensiva caso o mapa ainda exceda o limite rígido dentro da janela ativa
    if (rateLimitStore.size >= MAX_RATE_LIMIT_ENTRIES) {
      const overflow = rateLimitStore.size - MAX_RATE_LIMIT_ENTRIES + 1;
      let removed = 0;
      for (const k of rateLimitStore.keys()) {
        rateLimitStore.delete(k);
        removed += 1;
        if (removed >= overflow) break;
      }
    }
  }

  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  existing.count += 1;
  if (existing.count > maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { allowed: true };
}

export function enforceServerlessRateLimit(
  req: VercelLikeRequest,
  res: VercelLikeResponse,
  bucketPrefix: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const rl = checkServerlessRateLimit(req, bucketPrefix, maxRequests, windowMs);
  if (!rl.allowed) {
    if (rl.retryAfterSec) res.setHeader('Retry-After', String(rl.retryAfterSec));
    safeLogSecurityEvent('security.rate_limited', {
      bucket: bucketPrefix,
      ip: getClientIp(req),
      retryAfterSec: rl.retryAfterSec,
    });
    res.status(429).json({
      error: 'Muitas requisições em pouco tempo. Aguarde alguns instantes e tente novamente.',
    });
    return false;
  }
  return true;
}

/**
 * Autentica, aplica rate limiting, conecta ao MongoDB e verifica `tokenVersion` ativo
 * para todas as rotas protegidas das Vercel Serverless Functions.
 */
export async function requireAuthenticatedSession(
  req: VercelLikeRequest,
  res: VercelLikeResponse,
  options: { bucket: string; maxRequests?: number; windowMs?: number }
): Promise<AuthTokenPayload | null> {
  const allowed = enforceServerlessRateLimit(
    req,
    res,
    options.bucket,
    options.maxRequests ?? 240,
    options.windowMs ?? 15 * 60 * 1000
  );
  if (!allowed) return null;

  const userPayload = authenticateToken(req);
  if (!userPayload) {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }

  const connected = await connectDB();
  if (!connected) {
    res.status(503).json({ error: 'Database not connected' });
    return null;
  }

  const active = await verifyActiveSession(userPayload);
  if (!active) {
    safeLogSecurityEvent('auth.token_rejected', {
      userId: userPayload.userId,
      route: options.bucket,
    });
    res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    return null;
  }

  return userPayload;
}

function parseOriginSafe(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  try {
    return new URL(clean).origin;
  } catch {
    return '';
  }
}

const CAPACITOR_NATIVE_ORIGINS = new Set([
  'https://localhost',
  'capacitor://localhost',
]);

export function isOriginAllowedForServerless(origin: string): boolean {
  const cleanOrigin = (origin || '').trim().toLowerCase();
  const isProd = process.env.NODE_ENV === 'production';
  if (CAPACITOR_NATIVE_ORIGINS.has(cleanOrigin)) return true;
  if (!isProd && cleanOrigin === 'http://localhost') return true;

  const parsed = parseOriginSafe(origin);
  if (!parsed) return false;
  if (CAPACITOR_NATIVE_ORIGINS.has(parsed.toLowerCase())) return true;
  if (!isProd && parsed.toLowerCase() === 'http://localhost') return true;

  const frontendOrigin = parseOriginSafe(process.env.FRONTEND_URL);
  const vercelRaw = (process.env.VERCEL_URL || '').trim();
  const vercelOrigin = vercelRaw
    ? parseOriginSafe(vercelRaw.startsWith('http://') || vercelRaw.startsWith('https://') ? vercelRaw : `https://${vercelRaw}`)
    : '';
  const extra = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => parseOriginSafe(s))
    .filter(Boolean);

  return (
    (Boolean(frontendOrigin) && parsed === frontendOrigin) ||
    (Boolean(vercelOrigin) && parsed === vercelOrigin) ||
    extra.includes(parsed)
  );
}

export function applySecurityHeaders(res: ServerResponse, allowMethods: string) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Allow', allowMethods);
}

function appendSetCookie(res: ServerResponse, cookieValue: string) {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', cookieValue);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieValue]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieValue]);
  }
}

export function extractTokenFromServiceBody(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const tok = (body as { token?: unknown }).token;
  return typeof tok === 'string' && tok.length > 0 ? tok : null;
}

export function setAuthCookieOnResponse(
  res: ServerResponse,
  token: string,
  rememberMe = true
) {
  const maxAgeSec = rememberMe ? 7 * 24 * 60 * 60 : 12 * 60 * 60;
  appendSetCookie(res, buildAuthCookieHeader(token, maxAgeSec));
}

export function clearAuthCookieOnResponse(res: ServerResponse) {
  appendSetCookie(res, buildClearAuthCookieHeader());
}

export function handleOptionsPreflight(
  req: VercelLikeRequest,
  res: VercelLikeResponse,
  allowMethods: string
): boolean {
  applySecurityHeaders(res, allowMethods);
  const origin = extractSingleHeader(req, 'origin');
  if (origin && isOriginAllowedForServerless(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }
  if ((req.method || 'GET').toUpperCase() === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', allowMethods);
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
    res.status(204).end();
    return true;
  }
  return false;
}

export function getQueryParam(req: VercelLikeRequest, key: string): string {
  const fromQuery = req.query?.[key];
  if (typeof fromQuery === 'string' && fromQuery) return fromQuery;
  if (Array.isArray(fromQuery) && fromQuery[0]) return fromQuery[0];

  const rawUrl = req.url || '';
  const qIndex = rawUrl.indexOf('?');
  if (qIndex === -1) return '';
  const params = new URLSearchParams(rawUrl.slice(qIndex + 1));
  return params.get(key) || '';
}

export function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function sendInternalError(
  res: VercelLikeResponse,
  context: string,
  error: unknown,
  publicMessage = 'Erro interno no servidor.'
) {
  safeLogError(`API ${context}`, error);
  return res.status(500).json({ error: publicMessage });
}
