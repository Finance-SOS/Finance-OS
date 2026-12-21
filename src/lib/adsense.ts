import { hasAdsConsent } from './consent';
import { isNativePlatform } from './nativeAndroid';

export type PublicPageSlug =
  | 'guias'
  | 'calculadoras'
  | 'privacidade'
  | 'termos'
  | 'sobre'
  | 'cookies';

export function getPublicPageFromPath(pathname: string): PublicPageSlug | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/guias' || clean.startsWith('/guias/')) return 'guias';
  if (clean === '/calculadoras' || clean === '/ferramentas') return 'calculadoras';
  if (clean === '/privacidade' || clean === '/privacy') return 'privacidade';
  if (clean === '/termos' || clean === '/terms') return 'termos';
  if (clean === '/sobre' || clean === '/about') return 'sobre';
  if (clean === '/cookies') return 'cookies';
  return null;
}

export function getGuideSlugFromPath(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, '');
  const match = /^\/guias\/([a-z0-9-]+)$/i.exec(clean);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Política do Google AdSense: anúncios só podem ser exibidos em telas com
 * conteúdo editorial substancial ou ferramentas interativas úteis — nunca em
 * telas de login, carregamento ou páginas puramente legais (Privacidade, Termos, Cookies).
 */
export function isAdSenseEligiblePublicPage(page: PublicPageSlug): boolean {
  return page === 'guias' || page === 'calculadoras';
}

const ADSENSE_CLIENT_RE = /^ca-pub-\d{10,20}$/;
const ADSENSE_SLOT_RE = /^\d{6,20}$/;

const rawClient = (import.meta.env.VITE_ADSENSE_CLIENT || '').trim();
const rawSlotFooter = (import.meta.env.VITE_ADSENSE_SLOT_FOOTER || '').trim();
const rawSlotPublic = (import.meta.env.VITE_ADSENSE_SLOT_PUBLIC || '').trim();
const rawTestMode = String(import.meta.env.VITE_ADSENSE_TEST_MODE || '').trim().toLowerCase() === 'true';

export const ADSENSE_CLIENT = ADSENSE_CLIENT_RE.test(rawClient) ? rawClient : '';

export const ADSENSE_SLOTS = {
  footer: ADSENSE_SLOT_RE.test(rawSlotFooter) ? rawSlotFooter : '',
  publicPage: ADSENSE_SLOT_RE.test(rawSlotPublic)
    ? rawSlotPublic
    : ADSENSE_SLOT_RE.test(rawSlotFooter)
      ? rawSlotFooter
      : '',
};

export const ADSENSE_TEST_MODE = rawTestMode;

export function isValidAdSenseClient(client: string): boolean {
  return ADSENSE_CLIENT_RE.test(client.trim());
}

export function isValidAdSenseSlot(slot: string): boolean {
  return ADSENSE_SLOT_RE.test(slot.trim());
}

export function isAdSenseEnabled(): boolean {
  // Política do Google: AdSense é proibido em WebViews de apps nativos (Android/iOS)
  if (isNativePlatform()) return false;
  return Boolean(ADSENSE_CLIENT);
}

let scriptRequested = false;

/**
 * Carrega o script oficial do Google AdSense sob demanda (apenas uma vez)
 * quando VITE_ADSENSE_CLIENT está configurado, NÃO está em WebView nativo (APK)
 * E o usuário consentiu explicitamente com cookies de publicidade (LGPD Art. 7º, I).
 * Nunca é carregado em telas de login, cadastro, carregamento ou páginas legais.
 */
export function ensureAdSenseScript(): boolean {
  if (typeof document === 'undefined' || !ADSENSE_CLIENT) return false;
  if (isNativePlatform()) return false;
  if (!hasAdsConsent()) return false;
  if (
    scriptRequested ||
    document.querySelector('script[data-adsense-script="true"]') ||
    document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')
  ) {
    scriptRequested = true;
    return true;
  }

  scriptRequested = true;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.dataset.adsenseScript = 'true';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT)}`;
  document.head.appendChild(script);
  return true;
}
