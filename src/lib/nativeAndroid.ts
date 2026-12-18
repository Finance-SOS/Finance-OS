import { Capacitor } from '@capacitor/core';

export type NativeHapticKind = 'light' | 'medium' | 'success' | 'warning';

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

let splashHidden = false;

/**
 * Esconde a SplashScreen nativa apenas após o React ter pintado o primeiro frame,
 * eliminando flash branco/escuro na abertura do APK.
 * Plugins @capacitor/* são importados sob demanda para não inflar o bundle web.
 */
export async function hideNativeSplashScreen(): Promise<void> {
  if (splashHidden || !isNativePlatform()) return;
  splashHidden = true;
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide({ fadeOutDuration: 220 });
  } catch {
    // Ignora se já tiver sido ocultada ou não suportada
  }
}

/**
 * Sincroniza o estilo dos ícones e overlay da StatusBar do Android (Edge-to-Edge).
 */
export async function syncNativeStatusBar(darkTopBackdrop: boolean): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setStyle({
      style: darkTopBackdrop ? Style.Dark : Style.Light,
    });
    if (isNativeAndroid()) {
      await StatusBar.setBackgroundColor({
        color: darkTopBackdrop ? '#0e252c' : '#f6f9fa',
      });
    }
  } catch {
    // Ignora em ambientes sem StatusBar plugin ativo
  }
}

/**
 * Feedback tátil sutil em ações importantes no APK (registrar/pagar fatura, trocar aba, etc.).
 */
export async function triggerNativeHaptic(kind: NativeHapticKind = 'light'): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
    if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
    } else if (kind === 'warning') {
      await Haptics.notification({ type: NotificationType.Warning });
    } else if (kind === 'medium') {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } else {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch {
    // Ignora caso o dispositivo não possua motor háptico
  }
}

/**
 * Abre URLs externas em Chrome Custom Tabs no Android nativo (evitando sequestrar o WebView)
 * ou em nova aba segura no navegador web.
 */
export async function openExternalUrl(rawUrl: string): Promise<boolean> {
  const clean = (rawUrl || '').trim();
  if (!clean) return false;

  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }

    if (isNativePlatform()) {
      const { Browser } = await import('@capacitor/browser');
      await Browser.open({ url: parsed.toString() });
      return true;
    }

    if (typeof window !== 'undefined') {
      window.open(parsed.toString(), '_blank', 'noopener,noreferrer');
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Alterna a classe `body.keyboard-open` quando o teclado virtual do Android abre/fecha.
 */
export function setupNativeKeyboardListeners(): () => void {
  if (!isNativePlatform() || typeof document === 'undefined') {
    return () => {};
  }

  let disposed = false;
  const handles: Array<{ remove: () => Promise<void> }> = [];

  const setOpen = (open: boolean) => {
    if (disposed) return;
    document.body.classList.toggle('keyboard-open', open);
  };

  import('@capacitor/keyboard')
    .then(({ Keyboard }) => {
      if (disposed) return;
      return Promise.allSettled([
        Keyboard.addListener('keyboardWillShow', () => setOpen(true)),
        Keyboard.addListener('keyboardDidShow', () => setOpen(true)),
        Keyboard.addListener('keyboardWillHide', () => setOpen(false)),
        Keyboard.addListener('keyboardDidHide', () => setOpen(false)),
      ]).then((results) => {
        for (const r of results) {
          if (r.status === 'fulfilled') {
            if (disposed) {
              r.value.remove().catch(() => {});
            } else {
              handles.push(r.value);
            }
          }
        }
      });
    })
    .catch(() => {});

  return () => {
    disposed = true;
    document.body.classList.remove('keyboard-open');
    for (const h of handles) {
      h.remove().catch(() => {});
    }
  };
}

/**
 * Registra o comportamento nativo do botão/gesto Voltar do Android.
 */
export function registerAndroidBackButton(onBack: () => boolean): () => void {
  if (!isNativeAndroid()) {
    return () => {};
  }

  let disposed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  import('@capacitor/app')
    .then(({ App: CapApp }) => {
      if (disposed) return;
      return CapApp.addListener('backButton', () => {
        if (disposed) return;
        const handled = onBack();
        if (!handled) {
          CapApp.exitApp().catch(() => {});
        }
      }).then((h) => {
        if (disposed) {
          h.remove().catch(() => {});
        } else {
          handle = h;
        }
      });
    })
    .catch(() => {});

  return () => {
    disposed = true;
    handle?.remove().catch(() => {});
  };
}

export type SafeDeepLinkTarget =
  | { kind: 'tab'; tab: 'overview' | 'transactions' | 'incomes' | 'planning' | 'savings' | 'settings' }
  | { kind: 'public'; page: 'sobre' | 'privacidade' | 'termos' | 'cookies' };

const ALLOWED_DEEP_LINK_HOSTS = new Set(['www.osfinance.com.br', 'osfinance.com.br']);
const SAFE_TAB_PATHS: Record<string, SafeDeepLinkTarget> = {
  '/': { kind: 'tab', tab: 'overview' },
  '/overview': { kind: 'tab', tab: 'overview' },
  '/transactions': { kind: 'tab', tab: 'transactions' },
  '/faturas': { kind: 'tab', tab: 'transactions' },
  '/incomes': { kind: 'tab', tab: 'incomes' },
  '/receitas': { kind: 'tab', tab: 'incomes' },
  '/planning': { kind: 'tab', tab: 'planning' },
  '/compras': { kind: 'tab', tab: 'planning' },
  '/savings': { kind: 'tab', tab: 'savings' },
  '/metas': { kind: 'tab', tab: 'savings' },
  '/settings': { kind: 'tab', tab: 'settings' },
  '/ajustes': { kind: 'tab', tab: 'settings' },
  '/sobre': { kind: 'public', page: 'sobre' },
  '/about': { kind: 'public', page: 'sobre' },
  '/privacidade': { kind: 'public', page: 'privacidade' },
  '/privacy': { kind: 'public', page: 'privacidade' },
  '/termos': { kind: 'public', page: 'termos' },
  '/terms': { kind: 'public', page: 'termos' },
  '/cookies': { kind: 'public', page: 'cookies' },
};

/**
 * Valida estritamente Deep Links / Android App Links:
 * aceita apenas HTTPS no domínio oficial e mapeia exclusivamente para destinos de navegação
 * (nunca executa mutações ou ações sensíveis a partir de parâmetros da URL).
 */
export function parseSafeDeepLink(rawUrl: string): SafeDeepLinkTarget | null {
  const clean = (rawUrl || '').trim();
  if (!clean) return null;
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_DEEP_LINK_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    const normalizedPath = (parsed.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
    return SAFE_TAB_PATHS[normalizedPath] ?? null;
  } catch {
    return null;
  }
}

/**
 * Dispara evento de foco na janela quando o app volta do segundo plano no celular.
 */
export function registerNativeResumeSync(): () => void {
  if (!isNativePlatform() || typeof window === 'undefined') {
    return () => {};
  }

  let disposed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  import('@capacitor/app')
    .then(({ App: CapApp }) => {
      if (disposed) return;
      return CapApp.addListener('appStateChange', ({ isActive }) => {
        if (disposed || !isActive) return;
        window.dispatchEvent(new Event('focus'));
      }).then((h) => {
        if (disposed) {
          h.remove().catch(() => {});
        } else {
          handle = h;
        }
      });
    })
    .catch(() => {});

  return () => {
    disposed = true;
    handle?.remove().catch(() => {});
  };
}
