import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { fetchGoogleAuthClientId } from './authApi';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: 'popup' | 'redirect';
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      logo_alignment?: 'left' | 'center';
      width?: number;
      locale?: string;
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleIdApi;
      };
    };
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let gsiScriptPromise: Promise<boolean> | null = null;

function loadGoogleIdentityScript(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(true);
  }
  if (gsiScriptPromise) {
    return gsiScriptPromise;
  }

  gsiScriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve(true);
        return;
      }
      existing.addEventListener('load', () => resolve(Boolean(window.google?.accounts?.id)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.id));
    script.onerror = () => {
      gsiScriptPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

function GoogleLogoSvg() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A11.99 11.99 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.99-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.61l3.99 3.1C6.23 6.87 8.88 4.76 12 4.76z"
      />
    </svg>
  );
}

interface GoogleSignInButtonProps {
  mode: 'login' | 'register';
  isDark?: boolean;
  disabled?: boolean;
  onCredential: (credential: string) => void;
  onError: (message: string) => void;
}

export function GoogleSignInButton({
  mode,
  isDark = false,
  disabled = false,
  onCredential,
  onError,
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonHostRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  onCredentialRef.current = onCredential;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const [clientId, setClientId] = useState<string>('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'unconfigured' | 'script_error'>('loading');

  useEffect(() => {
    let active = true;

    async function setup() {
      const resolvedClientId = await fetchGoogleAuthClientId();
      if (!active) return;

      if (!resolvedClientId) {
        setClientId('');
        setStatus('unconfigured');
        return;
      }

      setClientId(resolvedClientId);
      const loaded = await loadGoogleIdentityScript();
      if (!active) return;

      if (!loaded || !window.google?.accounts?.id) {
        setStatus('script_error');
        return;
      }

      setStatus('ready');
    }

    void setup();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (status !== 'ready' || !clientId || !buttonHostRef.current || !window.google?.accounts?.id) {
      return;
    }

    const host = buttonHostRef.current;
    host.innerHTML = '';

    const measuredWidth = Math.max(
      240,
      Math.min(400, Math.floor(containerRef.current?.clientWidth || 360))
    );

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        ux_mode: 'popup',
        auto_select: false,
        cancel_on_tap_outside: true,
        callback: (response: GoogleCredentialResponse) => {
          if (response?.credential) {
            onCredentialRef.current(response.credential);
          } else {
            onErrorRef.current('Não foi possível obter a credencial da sua conta Google.');
          }
        },
      });

      window.google.accounts.id.renderButton(host, {
        type: 'standard',
        theme: isDark ? 'filled_black' : 'outline',
        size: 'large',
        text: mode === 'register' ? 'signup_with' : 'continue_with',
        shape: 'pill',
        logo_alignment: 'left',
        width: measuredWidth,
        locale: 'pt-BR',
      });
    } catch {
      setStatus('script_error');
    }
  }, [status, clientId, isDark, mode]);

  const fallbackLabel = mode === 'register' ? 'Cadastrar com Google' : 'Continuar com Google';

  return (
    <div ref={containerRef} data-anime-auth-field className="mt-4 space-y-3">
      {/* Divisor "ou" */}
      <div className="relative flex items-center gap-3">
        <span className="h-px flex-1 bg-(--border-hairline)" />
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          ou
        </span>
        <span className="h-px flex-1 bg-(--border-hairline)" />
      </div>

      {status === 'ready' ? (
        <div
          className={`flex justify-center transition-opacity ${
            disabled ? 'opacity-55 pointer-events-none' : ''
          }`}
        >
          <div
            ref={buttonHostRef}
            style={{ colorScheme: 'light' }}
            className="h-10 rounded-full overflow-hidden flex items-center justify-center [&>div]:flex [&>div]:items-center [&>div]:justify-center [&_iframe]:block!"
          />
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || status === 'loading'}
          onClick={() => {
            if (status === 'unconfigured') {
              onError(
                'Login com Google ainda não configurado neste ambiente. Defina GOOGLE_CLIENT_ID nas variáveis de ambiente.'
              );
            } else if (status === 'script_error') {
              onError(
                'Não foi possível carregar o serviço do Google. Verifique sua conexão ou bloqueador de scripts.'
              );
            }
          }}
          className="w-full h-11 rounded-full border border-(--border-hairline) bg-white dark:bg-white/6 hover:bg-zinc-50 dark:hover:bg-white/10 text-zinc-700 dark:text-zinc-100 text-[13px] font-medium inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60 shadow-2xs"
        >
          {status === 'loading' ? (
            <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
          ) : (
            <GoogleLogoSvg />
          )}
          <span>{status === 'loading' ? 'Carregando Google...' : fallbackLabel}</span>
        </button>
      )}
    </div>
  );
}
