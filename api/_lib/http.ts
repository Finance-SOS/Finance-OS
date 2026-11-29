import type { IncomingMessage, ServerResponse } from 'http';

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

const rateLimitStore = new Map<string, RateLimitBucket>();

export function getClientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : fwd;
  if (raw) {
    return raw.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

/**
 * Rate limit deslizante em memória para funções serverless Vercel.
 * Complementa a proteção de lockout no MongoDB (resetCodeAttempts).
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

export function applySecurityHeaders(res: ServerResponse, allowMethods: string) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Allow', allowMethods);
}

export function handleOptionsPreflight(
  req: VercelLikeRequest,
  res: VercelLikeResponse,
  allowMethods: string
): boolean {
  applySecurityHeaders(res, allowMethods);
  if ((req.method || 'GET').toUpperCase() === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', allowMethods);
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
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
  console.error(`[API ${context}]`, error);
  return res.status(500).json({ error: publicMessage });
}
