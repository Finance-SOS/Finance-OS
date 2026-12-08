import Clarity from '@microsoft/clarity';
import {
  CONSENT_STORAGE_KEY,
  CONSENT_UPDATED_EVENT,
  hasAdsConsent,
  hasAnalyticsConsent,
} from './consent';

const CLARITY_PROJECT_ID_RE = /^[a-zA-Z0-9_-]{6,32}$/;

const rawProjectId = (import.meta.env.VITE_CLARITY_PROJECT_ID || '').trim();

export const CLARITY_PROJECT_ID = CLARITY_PROJECT_ID_RE.test(rawProjectId) ? rawProjectId : '';

let clarityInitialized = false;

export function isValidClarityProjectId(projectId: string): boolean {
  return CLARITY_PROJECT_ID_RE.test(projectId.trim());
}

export function isClarityEnabled(projectIdOverride?: string): boolean {
  const candidate = (projectIdOverride ?? CLARITY_PROJECT_ID).trim();
  return Boolean(candidate && CLARITY_PROJECT_ID_RE.test(candidate));
}

/**
 * Inicializa o Microsoft Clarity com Consent Mode V2 (padrão oficial):
 * - Carrega a tag assim que um Project ID válido está configurado (permitindo a verificação
 *   da instalação no painel do Clarity).
 * - Envia `consentV2` imediatamente: sem opt-in em `analytics`, o Clarity opera com
 *   `analytics_Storage: 'denied'` (sem gravar cookies de rastreamento `_clck`/`_clsk`).
 * - Quando o usuário aceita ou revoga cookies no banner LGPD, atualiza `consentV2` em tempo real.
 * - Nunca envia PII (e-mail, nome, telefone ou valores financeiros).
 */
export function syncClarityWithConsent(projectIdOverride?: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const projectId = (projectIdOverride ?? CLARITY_PROJECT_ID).trim();
  if (!isValidClarityProjectId(projectId)) return false;

  if (!clarityInitialized) {
    Clarity.init(projectId);
    clarityInitialized = true;
  }

  const analyticsGranted = hasAnalyticsConsent();
  const adsGranted = hasAdsConsent();

  Clarity.consentV2({
    ad_Storage: adsGranted ? 'granted' : 'denied',
    analytics_Storage: analyticsGranted ? 'granted' : 'denied',
  });

  return analyticsGranted;
}

/**
 * Inicializa o Clarity imediatamente no boot e reage a mudanças no banner/modal de cookies.
 */
export function setupClarityConsentListener(projectIdOverride?: string): () => void {
  if (typeof window === 'undefined') return () => {};

  syncClarityWithConsent(projectIdOverride);

  const onConsentChange = () => {
    syncClarityWithConsent(projectIdOverride);
  };
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === CONSENT_STORAGE_KEY) {
      syncClarityWithConsent(projectIdOverride);
    }
  };

  window.addEventListener(CONSENT_UPDATED_EVENT, onConsentChange);
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener(CONSENT_UPDATED_EVENT, onConsentChange);
    window.removeEventListener('storage', onStorage);
  };
}

export function setClarityTag(key: string, value: string | string[]): void {
  if (!clarityInitialized || !hasAnalyticsConsent()) return;
  Clarity.setTag(key, value);
}

export function trackClarityEvent(eventName: string): void {
  if (!clarityInitialized || !hasAnalyticsConsent()) return;
  Clarity.event(eventName);
}

export function resetClarityStateForTests(): void {
  clarityInitialized = false;
}
