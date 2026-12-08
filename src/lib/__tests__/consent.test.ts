import { describe, it, expect } from 'vitest';
import { DEFAULT_CONSENT_STATE, sanitizeConsentState } from '../consent';
import { getPublicPageFromPath } from '../adsense';

describe('LGPD Consent & Legal routes', () => {
  it('defaults ads and analytics consent to false (strict opt-in)', () => {
    expect(DEFAULT_CONSENT_STATE.essential).toBe(true);
    expect(DEFAULT_CONSENT_STATE.decided).toBe(false);
    expect(DEFAULT_CONSENT_STATE.analytics).toBe(false);
    expect(DEFAULT_CONSENT_STATE.ads).toBe(false);
  });

  it('sanitizes untrusted persisted consent payloads safely', () => {
    expect(sanitizeConsentState(null).ads).toBe(false);
    expect(sanitizeConsentState({ ads: 'yes', essential: false }).essential).toBe(true);
    expect(sanitizeConsentState({ ads: 'yes' }).ads).toBe(false);

    const accepted = sanitizeConsentState({
      decided: true,
      preferences: true,
      ads: true,
      version: '2026.11',
      updatedAt: '2026-11-29T12:00:00.000Z',
    });
    expect(accepted.decided).toBe(true);
    expect(accepted.ads).toBe(true);
  });

  it('resolves all public legal routes including /cookies', () => {
    expect(getPublicPageFromPath('/privacidade')).toBe('privacidade');
    expect(getPublicPageFromPath('/cookies')).toBe('cookies');
    expect(getPublicPageFromPath('/termos')).toBe('termos');
    expect(getPublicPageFromPath('/sobre')).toBe('sobre');
    expect(getPublicPageFromPath('/dashboard')).toBeNull();
  });
});
