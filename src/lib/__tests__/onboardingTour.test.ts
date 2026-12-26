import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  ONBOARDING_TOUR_STEPS,
  computeTourCardPosition,
  hasCompletedLocalOnboarding,
  markLocalOnboardingCompleted,
  resetLocalOnboardingCompleted,
  shouldAutoStartOnboarding,
} from '../onboardingTour';
import { sanitizePreferencesPayload } from '../../../api/_lib/validators/settings';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('onboardingTour (Tutorial Guiado de Primeiro Acesso)', () => {
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    const memStorage = createMemoryStorage();
    Object.defineProperty(globalThis, 'window', {
      value: globalThis,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'localStorage', {
      value: memStorage,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalLocalStorage,
      configurable: true,
      writable: true,
    });
  });

  it('define etapas únicas começando pelas boas-vindas', () => {
    expect(ONBOARDING_TOUR_STEPS.length).toBeGreaterThanOrEqual(5);
    expect(ONBOARDING_TOUR_STEPS[0].id).toBe('welcome');
    const ids = new Set(ONBOARDING_TOUR_STEPS.map((s) => s.id));
    expect(ids.size).toBe(ONBOARDING_TOUR_STEPS.length);
  });

  it('persiste conclusão localmente isolada por usuário', () => {
    localStorage.setItem('user_data', JSON.stringify({ id: 'user_a' }));
    expect(hasCompletedLocalOnboarding()).toBe(false);

    markLocalOnboardingCompleted();
    expect(hasCompletedLocalOnboarding()).toBe(true);

    // Outro usuário no mesmo navegador ainda deve ver o tutorial
    localStorage.setItem('user_data', JSON.stringify({ id: 'user_b' }));
    expect(hasCompletedLocalOnboarding()).toBe(false);

    localStorage.setItem('user_data', JSON.stringify({ id: 'user_a' }));
    resetLocalOnboardingCompleted();
    expect(hasCompletedLocalOnboarding()).toBe(false);
  });

  it('dispara automaticamente apenas no primeiro acesso após carregamento e bootstrap sync', () => {
    expect(
      shouldAutoStartOnboarding({
        onboardingCompletedPref: false,
        localCompleted: false,
        isLoading: false,
        isBootstrapSynced: true,
        allowOfflineCacheView: false,
      })
    ).toBe(true);

    expect(
      shouldAutoStartOnboarding({
        onboardingCompletedPref: true,
        localCompleted: false,
        isLoading: false,
        isBootstrapSynced: true,
        allowOfflineCacheView: false,
      })
    ).toBe(false);

    expect(
      shouldAutoStartOnboarding({
        onboardingCompletedPref: false,
        localCompleted: true,
        isLoading: false,
        isBootstrapSynced: true,
        allowOfflineCacheView: false,
      })
    ).toBe(false);

    expect(
      shouldAutoStartOnboarding({
        onboardingCompletedPref: false,
        localCompleted: false,
        isLoading: true,
        isBootstrapSynced: true,
        allowOfflineCacheView: false,
      })
    ).toBe(false);

    expect(
      shouldAutoStartOnboarding({
        onboardingCompletedPref: false,
        localCompleted: false,
        isLoading: false,
        isBootstrapSynced: false,
        allowOfflineCacheView: false,
      })
    ).toBe(false);

    expect(
      shouldAutoStartOnboarding({
        onboardingCompletedPref: false,
        localCompleted: false,
        isLoading: false,
        isBootstrapSynced: false,
        allowOfflineCacheView: true,
      })
    ).toBe(true);
  });

  it('calcula posição centralizada, abaixo e acima respeitando os limites da viewport', () => {
    const centered = computeTourCardPosition(
      null,
      { width: 1280, height: 800 },
      { width: 400, height: 300 },
      'center'
    );
    expect(centered).toEqual({ top: 250, left: 440, centered: true });

    const below = computeTourCardPosition(
      { top: 20, left: 400, width: 300, height: 48 },
      { width: 1280, height: 800 },
      { width: 400, height: 300 },
      'bottom'
    );
    expect(below.centered).toBe(false);
    expect(below.top).toBe(82); // 20 + 48 + 14 gap

    // Perto do rodapé (ex.: botão do Assistente) deve inverter para cima
    const flippedUp = computeTourCardPosition(
      { top: 720, left: 1120, width: 130, height: 48 },
      { width: 1280, height: 800 },
      { width: 400, height: 300 },
      'top'
    );
    expect(flippedUp.top).toBe(406); // 720 - 300 - 14
    expect(flippedUp.left).toBe(866); // clamped: 1280 - 400 - 14
  });

  it('aceita onboardingCompleted no validador de preferências do backend', () => {
    expect(sanitizePreferencesPayload({ onboardingCompleted: true })).toEqual({
      onboardingCompleted: true,
    });
    expect(sanitizePreferencesPayload({ onboardingCompleted: false })).toEqual({
      onboardingCompleted: false,
    });
  });
});
