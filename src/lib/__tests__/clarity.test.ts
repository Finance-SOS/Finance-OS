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

describe('Microsoft Clarity integration (LGPD opt-in)', () => {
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
    expect(isValidClarityProjectId('p1a2b3c4d5')).toBe(true);
    expect(isValidClarityProjectId('abc')).toBe(false);
    expect(isValidClarityProjectId('id com espaco')).toBe(false);
    expect(isValidClarityProjectId('<script>alert(1)</script>')).toBe(false);
  });

  it('não inicializa o Clarity antes do consentimento explícito em analytics', () => {
    expect(syncClarityWithConsent('p1a2b3c4d5')).toBe(false);
    expect(initMock).not.toHaveBeenCalled();

    saveCookieConsent({ preferences: true, analytics: false, ads: true });
    expect(syncClarityWithConsent('p1a2b3c4d5')).toBe(false);
    expect(initMock).not.toHaveBeenCalled();
  });

  it('inicializa uma única vez após opt-in, respeita tags/eventos e revoga via consentV2', () => {
    saveCookieConsent({ preferences: true, analytics: true, ads: false });

    expect(syncClarityWithConsent('p1a2b3c4d5')).toBe(true);
    expect(initMock).toHaveBeenCalledTimes(1);
    expect(initMock).toHaveBeenCalledWith('p1a2b3c4d5');
    expect(consentV2Mock).toHaveBeenCalledWith({
      ad_Storage: 'denied',
      analytics_Storage: 'granted',
    });

    // Segunda chamada não re-inicializa
    expect(syncClarityWithConsent('p1a2b3c4d5')).toBe(true);
    expect(initMock).toHaveBeenCalledTimes(1);

    setClarityTag('theme', 'dark');
    trackClarityEvent('tab_changed');
    expect(setTagMock).toHaveBeenCalledWith('theme', 'dark');
    expect(eventMock).toHaveBeenCalledWith('tab_changed');

    // Revogação de consentimento sinaliza denied e bloqueia novas tags/eventos
    saveCookieConsent({ preferences: true, analytics: false, ads: false });
    expect(syncClarityWithConsent('p1a2b3c4d5')).toBe(false);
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
