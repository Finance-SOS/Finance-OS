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
