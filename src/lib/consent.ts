import { useEffect, useState, useCallback } from 'react';
import { APP_INFO } from './constants';

/**
 * Gestão granular de consentimento de cookies e armazenamento local (LGPD Art. 7º, I e Art. 8º).
 * - `essential`: sempre true (sessão JWT, segurança, CSRF/anti-abuso).
 * - `preferences`: preferências visuais e cache offline local.
 * - `analytics`: telemetria de usabilidade (Microsoft Clarity) — opt-in estrito (false por padrão).
 * - `ads`: publicidade / cookies de terceiros (Google AdSense) — opt-in estrito (false por padrão).
 */

export interface CookieConsentState {
  version: string;
  decided: boolean;
  essential: true;
  preferences: boolean;
  analytics: boolean;
  ads: boolean;
  updatedAt: string | null;
}

export const CONSENT_STORAGE_KEY = 'cookie_consent_v1';
export const CONSENT_UPDATED_EVENT = 'cookie-consent-updated';
export const OPEN_CONSENT_MODAL_EVENT = 'open-cookie-preferences';

export const DEFAULT_CONSENT_STATE: CookieConsentState = {
  version: APP_INFO.policyVersion,
  decided: false,
  essential: true,
  preferences: true,
  analytics: false,
  ads: false,
  updatedAt: null,
};

export function sanitizeConsentState(raw: unknown): CookieConsentState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CONSENT_STATE };
  }
  const obj = raw as Record<string, unknown>;
  return {
    version: typeof obj.version === 'string' && obj.version ? obj.version : APP_INFO.policyVersion,
    decided: Boolean(obj.decided),
    essential: true,
    preferences: typeof obj.preferences === 'boolean' ? obj.preferences : true,
    analytics: obj.analytics === true,
    ads: obj.ads === true,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : null,
  };
}

export function getCookieConsent(): CookieConsentState {
  if (typeof window === 'undefined') return { ...DEFAULT_CONSENT_STATE };
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONSENT_STATE };
    return sanitizeConsentState(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CONSENT_STATE };
  }
}

export function saveCookieConsent(choices: {
  preferences: boolean;
  analytics?: boolean;
  ads: boolean;
}): CookieConsentState {
  const next: CookieConsentState = {
    version: APP_INFO.policyVersion,
    decided: true,
    essential: true,
    preferences: Boolean(choices.preferences),
    analytics: Boolean(choices.analytics),
    ads: Boolean(choices.ads),
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(CONSENT_UPDATED_EVENT, { detail: next }));
  }
  return next;
}

export function hasAnalyticsConsent(): boolean {
  const state = getCookieConsent();
  return state.decided && state.analytics === true;
}

export function hasAdsConsent(): boolean {
  const state = getCookieConsent();
  return state.decided && state.ads === true;
}

export function openCookiePreferencesModal(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_CONSENT_MODAL_EVENT));
}

export function useCookieConsent() {
  const [consent, setConsent] = useState<CookieConsentState>(() => getCookieConsent());

  useEffect(() => {
    const refresh = () => setConsent(getCookieConsent());
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === CONSENT_STORAGE_KEY) refresh();
    };
    window.addEventListener(CONSENT_UPDATED_EVENT, refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CONSENT_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const updateConsent = useCallback(
    (choices: { preferences: boolean; analytics?: boolean; ads: boolean }) => {
      const saved = saveCookieConsent(choices);
      setConsent(saved);
      return saved;
    },
    []
  );

  const acceptAll = useCallback(
    () => updateConsent({ preferences: true, analytics: true, ads: true }),
    [updateConsent]
  );
  const rejectNonEssential = useCallback(
    () => updateConsent({ preferences: true, analytics: false, ads: false }),
    [updateConsent]
  );

  return {
    consent,
    updateConsent,
    acceptAll,
    rejectNonEssential,
    openPreferences: openCookiePreferencesModal,
  };
}
