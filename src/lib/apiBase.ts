import { Capacitor } from '@capacitor/core';

export const DEFAULT_PRODUCTION_API_URL = 'https://www.osfinance.com.br';
export const COOKIE_SESSION_MARKER = 'cookie-session';

/**
 * Indica se o ambiente atual é um navegador web padrão (same-origin) onde a sessão
 * deve ser protegida exclusivamente em cookie HttpOnly (sem expor JWT no localStorage).
 */
export function shouldUseHttpOnlyCookieAuth(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    !isCapacitorNativeRuntime() &&
    !getApiBaseUrl()
  );
}

/**
 * Normaliza e valida a URL base da API remota.
 * Aceita apenas HTTPS em produção (ou HTTP apenas para localhost/emulador Android em testes locais).
 */
export function normalizeApiBaseUrl(raw?: string): string {
  const clean = (raw || '').trim().replace(/\/+$/, '');
  if (!clean) return '';

  try {
    const parsed = new URL(clean);
    const isHttps = parsed.protocol === 'https:';
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        parsed.hostname === '10.0.2.2');

    if (!isHttps && !isLocalHttp) {
      return '';
    }
    return `${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return '';
  }
}

export function isCapacitorNativeRuntime(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Retorna a base da API para chamadas `/api/*`.
 * - Na web (Vercel / dev): retorna string vazia (mantém chamadas relativas same-origin).
 * - No APK embarcado (Capacitor): usa `VITE_API_BASE_URL` ou o fallback de produção.
 */
export function getApiBaseUrl(): string {
  const envUrl = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);
  if (envUrl) return envUrl;
  if (isCapacitorNativeRuntime()) {
    return DEFAULT_PRODUCTION_API_URL;
  }
  return '';
}

/**
 * Reescreve caminhos relativos `/api` e `/api/...` para o servidor remoto quando configurado.
 * Nunca altera URLs externas ou assets estáticos locais.
 */
export function resolveApiUrl(url: string, baseUrl = getApiBaseUrl()): string {
  if (!baseUrl) return url;
  if (url === '/api' || url.startsWith('/api/') || url.startsWith('/api?')) {
    return `${baseUrl}${url}`;
  }
  return url;
}

let fetchInterceptorInstalled = false;

function isRelativeApiPath(url: string): boolean {
  return url === '/api' || url.startsWith('/api/') || url.startsWith('/api?');
}

function stripCookieMarkerBearer(init?: RequestInit): RequestInit {
  const nextInit: RequestInit = {
    ...init,
    credentials: init?.credentials ?? 'same-origin',
  };

  if (!init?.headers) return nextInit;

  const headers = new Headers(init.headers);
  const auth = headers.get('authorization');
  if (auth && auth.trim().toLowerCase() === `bearer ${COOKIE_SESSION_MARKER}`) {
    headers.delete('authorization');
  }
  nextInit.headers = headers;
  return nextInit;
}

/**
 * Instala um wrapper transparente sobre `window.fetch`:
 * - Na web (same-origin): garante `credentials: 'same-origin'` nas chamadas `/api/*` para envio
 *   automático do cookie HttpOnly e remove o placeholder `Bearer cookie-session`.
 * - No APK embarcado (Capacitor): redireciona `/api/*` para o servidor remoto em HTTPS.
 */
export function installApiFetchInterceptor(baseUrl = getApiBaseUrl()): boolean {
  if (fetchInterceptorInstalled) return true;
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return false;
  }

  const originalFetch = window.fetch.bind(window);
  fetchInterceptorInstalled = true;

  window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (typeof input === 'string') {
      if (isRelativeApiPath(input)) {
        if (baseUrl) {
          return originalFetch(resolveApiUrl(input, baseUrl), init);
        }
        return originalFetch(input, stripCookieMarkerBearer(init));
      }
      return originalFetch(input, init);
    }

    if (input instanceof URL) {
      if (
        input.origin === window.location.origin &&
        (input.pathname === '/api' || input.pathname.startsWith('/api/'))
      ) {
        if (baseUrl) {
          return originalFetch(`${baseUrl}${input.pathname}${input.search}`, init);
        }
        return originalFetch(input, stripCookieMarkerBearer(init));
      }
      return originalFetch(input, init);
    }

    if (typeof Request !== 'undefined' && input instanceof Request) {
      try {
        const parsed = new URL(input.url);
        if (
          parsed.origin === window.location.origin &&
          (parsed.pathname === '/api' || parsed.pathname.startsWith('/api/'))
        ) {
          if (baseUrl) {
            const rewritten = new Request(`${baseUrl}${parsed.pathname}${parsed.search}`, input);
            return originalFetch(rewritten, init);
          }
          const headers = new Headers(input.headers);
          const auth = headers.get('authorization');
          if (auth && auth.trim().toLowerCase() === `bearer ${COOKIE_SESSION_MARKER}`) {
            headers.delete('authorization');
          }
          const nextReq = new Request(input, {
            ...init,
            headers,
            credentials: init?.credentials ?? 'same-origin',
          });
          return originalFetch(nextReq);
        }
      } catch {
        // segue fluxo original se a URL não for parseável
      }
    }

    return originalFetch(input, init);
  };

  return true;
}
