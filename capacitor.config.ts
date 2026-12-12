import type { CapacitorConfig } from '@capacitor/cli';

const DEFAULT_APP_URL = 'https://planilha-de-financas.vercel.app';

function resolveServerUrl(): string {
  const raw = (process.env.ANDROID_APP_URL || process.env.FRONTEND_URL || DEFAULT_APP_URL).trim();
  if (!raw) return DEFAULT_APP_URL;
  return raw.replace(/\/+$/, '');
}

const serverUrl = resolveServerUrl();

let allowedHost = 'planilha-de-financas.vercel.app';
try {
  allowedHost = new URL(serverUrl).hostname;
} catch {
  // mantém host padrão caso a URL informada seja inválida
}

const config: CapacitorConfig = {
  appId: (process.env.ANDROID_APP_ID || 'app.planilhafinancas.mobile').trim(),
  appName: (process.env.ANDROID_APP_NAME || 'Finanças').trim(),
  webDir: 'dist',
  server: {
    url: serverUrl,
    cleartext: false,
    androidScheme: 'https',
    allowNavigation: [allowedHost, `*.${allowedHost}`],
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#161614',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
