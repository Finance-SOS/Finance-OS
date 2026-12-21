import crypto from 'crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { isValidEmail } from './auth.js';

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS: [string, ...string[]] = [
  'https://accounts.google.com',
  'accounts.google.com',
];
const DEFAULT_JWKS_TTL_MS = 60 * 60 * 1000; // 1 hora

export interface GoogleJwk {
  kty: string;
  kid?: string;
  alg?: string;
  use?: string;
  n?: string;
  e?: string;
  [key: string]: unknown;
}

export interface VerifiedGoogleProfile {
  googleId: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture?: string;
}

type JwksFetcher = () => Promise<{ keys: GoogleJwk[]; ttlMs?: number }>;

let cachedJwks: { keys: GoogleJwk[]; expiresAt: number } | null = null;

export function clearGoogleJwksCache(): void {
  cachedJwks = null;
}

/**
 * Retorna os Client IDs do Google configurados nas variáveis de ambiente
 * (`GOOGLE_CLIENT_ID` e/ou `VITE_GOOGLE_CLIENT_ID`, aceitando múltiplos separados por vírgula).
 */
export function getConfiguredGoogleClientIds(): string[] {
  const raw = [process.env.GOOGLE_CLIENT_ID, process.env.VITE_GOOGLE_CLIENT_ID]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .join(',');

  if (!raw) return [];

  const unique = new Set<string>();
  for (const part of raw.split(/[\s,;]+/)) {
    const clean = part.trim();
    if (clean) unique.add(clean);
  }
  return Array.from(unique);
}

export function getPrimaryGoogleClientId(): string {
  return getConfiguredGoogleClientIds()[0] || '';
}

function parseMaxAgeMs(cacheControlHeader: string | null): number {
  if (!cacheControlHeader) return DEFAULT_JWKS_TTL_MS;
  const match = cacheControlHeader.match(/max-age=(\d+)/i);
  if (!match) return DEFAULT_JWKS_TTL_MS;
  const seconds = parseInt(match[1], 10);
  if (!Number.isFinite(seconds) || seconds <= 0) return DEFAULT_JWKS_TTL_MS;
  return Math.min(Math.max(seconds * 1000, 60_000), 24 * 60 * 60 * 1000);
}

async function fetchGoogleJwksDefault(): Promise<{ keys: GoogleJwk[]; ttlMs?: number }> {
  const res = await fetch(GOOGLE_JWKS_URL, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Falha ao obter chaves públicas do Google (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as { keys?: GoogleJwk[] };
  if (!Array.isArray(data?.keys) || data.keys.length === 0) {
    throw new Error('JWKS do Google retornou vazio.');
  }
  return {
    keys: data.keys,
    ttlMs: parseMaxAgeMs(res.headers.get('cache-control')),
  };
}

async function getGooglePublicKeyForKid(
  kid: string,
  fetcher: JwksFetcher = fetchGoogleJwksDefault
): Promise<crypto.KeyObject | null> {
  const now = Date.now();
  const useCustomFetcher = fetcher !== fetchGoogleJwksDefault;

  if (!useCustomFetcher && cachedJwks && cachedJwks.expiresAt > now) {
    const hit = cachedJwks.keys.find((k) => k.kid === kid && k.kty === 'RSA');
    if (hit) {
      return crypto.createPublicKey({ key: hit as JsonWebKey, format: 'jwk' });
    }
  }

  // Atualiza JWKS (também trata rotação de chave quando `kid` não estava no cache)
  const fresh = await fetcher();
  if (!useCustomFetcher) {
    cachedJwks = {
      keys: fresh.keys,
      expiresAt: now + (fresh.ttlMs ?? DEFAULT_JWKS_TTL_MS),
    };
  }

  const found = fresh.keys.find((k) => k.kid === kid && k.kty === 'RSA');
  if (!found) return null;
  return crypto.createPublicKey({ key: found as JsonWebKey, format: 'jwk' });
}

function sanitizeGooglePictureUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1024) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export interface VerifyGoogleTokenOptions {
  allowedClientIds?: string[];
  jwksFetcher?: JwksFetcher;
}

/**
 * Valida criptograficamente um Google ID Token (JWT RS256 emitido pelo Google Identity Services):
 * - Confirma assinatura com a chave pública oficial (JWKS do Google)
 * - Confirma `iss`, `aud` (Client ID autorizado), `exp` e `email_verified === true`
 */
export async function verifyGoogleIdToken(
  idToken: string,
  options: VerifyGoogleTokenOptions = {}
): Promise<VerifiedGoogleProfile> {
  const cleanToken = typeof idToken === 'string' ? idToken.trim() : '';
  if (!cleanToken || cleanToken.length > 8192) {
    throw new Error('Token do Google inválido.');
  }

  const allowedClientIds = options.allowedClientIds ?? getConfiguredGoogleClientIds();
  if (allowedClientIds.length === 0) {
    throw new Error('Login com Google não configurado neste servidor.');
  }

  const decodedComplete = jwt.decode(cleanToken, { complete: true });
  if (
    !decodedComplete ||
    typeof decodedComplete !== 'object' ||
    !decodedComplete.header ||
    decodedComplete.header.alg !== 'RS256' ||
    typeof decodedComplete.header.kid !== 'string' ||
    !decodedComplete.header.kid
  ) {
    throw new Error('Token do Google malformado ou algoritmo não suportado.');
  }

  const publicKey = await getGooglePublicKeyForKid(
    decodedComplete.header.kid,
    options.jwksFetcher
  );
  if (!publicKey) {
    throw new Error('Chave de assinatura do Google não reconhecida.');
  }

  const audience: [string, ...string[]] = [allowedClientIds[0], ...allowedClientIds.slice(1)];

  let payload: string | JwtPayload;
  try {
    payload = jwt.verify(cleanToken, publicKey, {
      algorithms: ['RS256'],
      issuer: GOOGLE_ISSUERS,
      audience,
    });
  } catch {
    throw new Error('Sessão do Google inválida ou expirada. Tente novamente.');
  }

  if (!payload || typeof payload === 'string') {
    throw new Error('Payload do Google inválido.');
  }

  const googleId = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  const rawEmail = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const emailVerified = payload.email_verified === true;

  if (!googleId || !isValidEmail(rawEmail)) {
    throw new Error('Dados de conta Google incompletos.');
  }
  if (!emailVerified) {
    throw new Error('Sua conta Google precisa ter um e-mail verificado para continuar.');
  }

  const rawName = typeof payload.name === 'string' ? payload.name.trim().slice(0, 100) : '';
  const picture = sanitizeGooglePictureUrl(payload.picture);

  return {
    googleId,
    email: rawEmail,
    emailVerified: true,
    name: rawName || rawEmail.split('@')[0],
    picture,
  };
}
