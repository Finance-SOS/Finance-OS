import { describe, it, expect, beforeEach, vi } from 'vitest';

const { initMock, consentV2Mock, setTagMock, eventMock } = vi.hoisted(() => ({
  initMock: vi.fn(),
  consentV2Mock: vi.fn(),
  setTagMock: vi.fn(),
  eventMock: vi.fn(),
}));

vi.mock('@microsoft/clarity', () => ({
  default: {
    init: initMock,
    consentV2: consentV2Mock,
    setTag: setTagMock,
    event: eventMock,
  },
}));

import {
  isValidClarityProjectId,
  resetClarityStateForTests,
  setClarityTag,
  syncClarityWithConsent,
  trackClarityEvent,
} from '../clarity';
import { saveCookieConsent } from '../consent';

const memoryStorage = new Map<string, string>();

const mockLocalStorage = {
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, String(value));
  },
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  clear: () => {
    memoryStorage.clear();
  },
};

describe('Microsoft Clarity integration (Consent Mode V2)', () => {
  beforeEach(() => {
    memoryStorage.clear();
    initMock.mockClear();
    consentV2Mock.mockClear();
    setTagMock.mockClear();
    eventMock.mockClear();
    resetClarityStateForTests();
    vi.stubGlobal('localStorage', mockLocalStorage);
    vi.stubGlobal('window', {
      dispatchEvent: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('document', {});
  });

  it('valida o formato do Project ID do Clarity', () => {
    expect(isValidClarityProjectId('zpyckex3yv')).toBe(true);
    expect(isValidClarityProjectId('abc')).toBe(false);
    expect(isValidClarityProjectId('id com espaco')).toBe(false);
    expect(isValidClarityProjectId('<script>alert(1)</script>')).toBe(false);
  });

  it('inicializa a tag no boot em modo sem cookies (analytics_Storage: denied) antes do opt-in', () => {
    expect(syncClarityWithConsent('zpyckex3yv')).toBe(false);
    expect(initMock).toHaveBeenCalledTimes(1);
    expect(initMock).toHaveBeenCalledWith('zpyckex3yv');
    expect(consentV2Mock).toHaveBeenCalledWith({
      ad_Storage: 'denied',
      analytics_Storage: 'denied',
    });

    // Tags e eventos personalizados ficam bloqueados sem consentimento
    setClarityTag('theme', 'dark');
    trackClarityEvent('before_opt_in');
    expect(setTagMock).not.toHaveBeenCalled();
    expect(eventMock).not.toHaveBeenCalled();
  });

  it('atualiza para granted após opt-in sem reinicializar e revoga corretamente', () => {
    syncClarityWithConsent('zpyckex3yv');
    expect(initMock).toHaveBeenCalledTimes(1);

    saveCookieConsent({ preferences: true, analytics: true, ads: false });
    expect(syncClarityWithConsent('zpyckex3yv')).toBe(true);
    expect(initMock).toHaveBeenCalledTimes(1);
    expect(consentV2Mock).toHaveBeenLastCalledWith({
      ad_Storage: 'denied',
      analytics_Storage: 'granted',
    });

    setClarityTag('theme', 'dark');
    trackClarityEvent('tab_changed');
    expect(setTagMock).toHaveBeenCalledWith('theme', 'dark');
    expect(eventMock).toHaveBeenCalledWith('tab_changed');

    // Revogação de consentimento sinaliza denied e bloqueia novas tags/eventos
    saveCookieConsent({ preferences: true, analytics: false, ads: false });
    expect(syncClarityWithConsent('zpyckex3yv')).toBe(false);
    expect(consentV2Mock).toHaveBeenLastCalledWith({
      ad_Storage: 'denied',
      analytics_Storage: 'denied',
    });

    setTagMock.mockClear();
    eventMock.mockClear();
    setClarityTag('theme', 'light');
    trackClarityEvent('after_revoke');
    expect(setTagMock).not.toHaveBeenCalled();
    expect(eventMock).not.toHaveBeenCalled();
  });
});
