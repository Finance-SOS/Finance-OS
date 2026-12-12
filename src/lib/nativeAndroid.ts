import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Keyboard } from '@capacitor/keyboard';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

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
 */
export async function hideNativeSplashScreen(): Promise<void> {
  if (splashHidden || !isNativePlatform()) return;
  splashHidden = true;
  try {
    await SplashScreen.hide({ fadeOutDuration: 220 });
  } catch {
    // Ignora se já tiver sido ocultada ou não suportada
  }
}

/**
 * Sincroniza o estilo dos ícones e overlay da StatusBar do Android (Edge-to-Edge).
 * - Quando `darkTopBackdrop` é true (Dashboard e Login com hero teal escuro), usa ícones brancos (`Style.Dark`).
 * - Quando `darkTopBackdrop` é false (ex.: páginas legais no tema claro), usa ícones escuros (`Style.Light`).
 */
export async function syncNativeStatusBar(darkTopBackdrop: boolean): Promise<void> {
  if (!isNativePlatform()) return;
  try {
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
 * Alterna a classe `body.keyboard-open` quando o teclado virtual do Android abre/fecha,
 * permitindo ocultar a barra de navegação inferior fixa enquanto o usuário digita.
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

  Promise.allSettled([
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
 * Se `onBack()` retornar `true`, o evento é consumido; caso retorne `false`, o app é fechado.
 */
export function registerAndroidBackButton(onBack: () => boolean): () => void {
  if (!isNativeAndroid()) {
    return () => {};
  }

  let disposed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  CapApp.addListener('backButton', () => {
    if (disposed) return;
    const handled = onBack();
    if (!handled) {
      CapApp.exitApp().catch(() => {});
    }
  })
    .then((h) => {
      if (disposed) {
        h.remove().catch(() => {});
      } else {
        handle = h;
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    handle?.remove().catch(() => {});
  };
}

/**
 * Dispara evento de foco na janela quando o app volta do segundo plano no celular,
 * acionando imediatamente a sincronização automática (`useRealtimeSync`).
 */
export function registerNativeResumeSync(): () => void {
  if (!isNativePlatform() || typeof window === 'undefined') {
    return () => {};
  }

  let disposed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  CapApp.addListener('appStateChange', ({ isActive }) => {
    if (disposed || !isActive) return;
    window.dispatchEvent(new Event('focus'));
  })
    .then((h) => {
      if (disposed) {
        h.remove().catch(() => {});
      } else {
        handle = h;
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    handle?.remove().catch(() => {});
  };
}
