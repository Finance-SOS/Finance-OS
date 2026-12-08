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
 * Inicializa ou atualiza o consentimento do Microsoft Clarity sob demanda:
 * - Só carrega o SDK após consentimento explícito em `analytics` (LGPD Art. 7º, I).
 * - Caso o usuário revogue o consentimento depois, sinaliza `consentV2` como `denied`.
 * - Nunca envia PII (e-mail, nome, telefone ou valores financeiros).
 */
export function syncClarityWithConsent(projectIdOverride?: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const projectId = (projectIdOverride ?? CLARITY_PROJECT_ID).trim();
  if (!isValidClarityProjectId(projectId)) return false;

  const analyticsGranted = hasAnalyticsConsent();
  const adsGranted = hasAdsConsent();

  if (analyticsGranted) {
    if (!clarityInitialized) {
      Clarity.init(projectId);
      clarityInitialized = true;
    }
    Clarity.consentV2({
      ad_Storage: adsGranted ? 'granted' : 'denied',
      analytics_Storage: 'granted',
    });
    return true;
  }

  if (clarityInitialized) {
    Clarity.consentV2({
      ad_Storage: adsGranted ? 'granted' : 'denied',
      analytics_Storage: 'denied',
    });
  }

  return false;
}

/**
 * Sincroniza o Clarity imediatamente no boot e reage a mudanças no banner/modal de cookies.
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
