import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize } from '@capacitor/keyboard';

const DEFAULT_APP_URL = 'https://www.osfinance.com.br';
const USE_REMOTE_URL = String(process.env.ANDROID_USE_REMOTE_URL || '').trim().toLowerCase() === 'true';

function resolveServerUrl(): string {
  const raw = (process.env.ANDROID_APP_URL || process.env.FRONTEND_URL || DEFAULT_APP_URL).trim();
  if (!raw) return DEFAULT_APP_URL;
  return raw.replace(/\/+$/, '');
}

const serverUrl = resolveServerUrl();

let allowedHost = 'www.osfinance.com.br';
try {
  allowedHost = new URL(serverUrl).hostname;
} catch {
  // mantém host padrão caso a URL informada seja inválida
}

const config: CapacitorConfig = {
  appId: (process.env.ANDROID_APP_ID || 'app.planilhafinancas.mobile').trim(),
  appName: (process.env.ANDROID_APP_NAME || 'Finanças').trim(),
  webDir: 'dist',
  server: USE_REMOTE_URL
    ? {
        url: serverUrl,
        cleartext: false,
        androidScheme: 'https',
        errorPath: 'offline.html',
        allowNavigation: [allowedHost, `*.${allowedHost}`],
      }
    : {
        // Modo padrão: bundle web embarcado no APK (abertura instantânea + offline-first)
        androidScheme: 'https',
        hostname: 'localhost',
        cleartext: false,
        errorPath: 'offline.html',
      },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0e252c',
    // IMPORTANTE: manter `false` para usar o InputConnection nativo do Chromium/WebView,
    // preservando sugestões do Gboard, autocorreção, deslize e primeira letra maiúscula.
    captureInput: false,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      launchShowDuration: 0,
      backgroundColor: '#0e252c',
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#0e252c',
    },
    Keyboard: {
      resize: KeyboardResize.Body,
      resizeOnFullScreen: true,
    },
  },
};

export default config;
