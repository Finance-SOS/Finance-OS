import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const pluginMocks = vi.hoisted(() => ({
  getPassword: vi.fn(),
  savePassword: vi.fn(),
  isNativeAndroid: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  registerPlugin: () => ({
    getPassword: pluginMocks.getPassword,
    savePassword: pluginMocks.savePassword,
  }),
}));

vi.mock('../nativeAndroid', () => ({
  isNativeAndroid: () => pluginMocks.isNativeAndroid(),
}));

import {
  isNativePasswordManagerSupported,
  requestSavedPasswordCredential,
  savePasswordCredential,
} from '../passwordManager';

describe('passwordManager (Android Credential Manager & Web Credentials API)', () => {
  const originalNavigator = globalThis.navigator;
  const originalWindow = globalThis.window;

  beforeEach(() => {
    pluginMocks.getPassword.mockReset();
    pluginMocks.savePassword.mockReset();
    pluginMocks.isNativeAndroid.mockReturnValue(false);
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
  });

  it('reporta suporte nativo apenas no Android Capacitor', () => {
    pluginMocks.isNativeAndroid.mockReturnValue(false);
    expect(isNativePasswordManagerSupported()).toBe(false);

    pluginMocks.isNativeAndroid.mockReturnValue(true);
    expect(isNativePasswordManagerSupported()).toBe(true);
  });

  it('recupera e salva credenciais via plugin nativo GooglePasswordManager no Android', async () => {
    pluginMocks.isNativeAndroid.mockReturnValue(true);
    pluginMocks.getPassword.mockResolvedValue({
      found: true,
      username: 'rafael@osfinance.com.br',
      password: 'StrongPassword123',
    });
    pluginMocks.savePassword.mockResolvedValue({ saved: true });

    const loaded = await requestSavedPasswordCredential();
    expect(loaded).toEqual({
      found: true,
      username: 'rafael@osfinance.com.br',
      password: 'StrongPassword123',
    });

    const saved = await savePasswordCredential('  rafael@osfinance.com.br  ', 'StrongPassword123');
    expect(saved).toBe(true);
    expect(pluginMocks.savePassword).toHaveBeenCalledWith({
      username: 'rafael@osfinance.com.br',
      password: 'StrongPassword123',
    });
  });

  it('propaga cancelamento e trata falhas do plugin nativo sem lançar exceção', async () => {
    pluginMocks.isNativeAndroid.mockReturnValue(true);
    pluginMocks.getPassword.mockResolvedValue({ found: false, cancelled: true });

    expect(await requestSavedPasswordCredential()).toEqual({ found: false, cancelled: true });

    pluginMocks.getPassword.mockRejectedValue(new Error('CredentialManager unavailable'));
    expect(await requestSavedPasswordCredential()).toEqual({ found: false });

    pluginMocks.savePassword.mockRejectedValue(new Error('save failed'));
    expect(await savePasswordCredential('user@example.com', 'Secret123')).toBe(false);
  });

  it('rejeita credenciais vazias antes de chamar plugin ou Web API', async () => {
    pluginMocks.isNativeAndroid.mockReturnValue(true);
    expect(await savePasswordCredential('   ', 'Secret123')).toBe(false);
    expect(await savePasswordCredential('user@example.com', '')).toBe(false);
    expect(pluginMocks.savePassword).not.toHaveBeenCalled();
  });

  it('usa Credential Management API na Web quando disponível', async () => {
    pluginMocks.isNativeAndroid.mockReturnValue(false);
    const mockGet = vi.fn().mockResolvedValue({
      type: 'password',
      id: 'web@osfinance.com.br',
      password: 'WebPassword99',
    });
    const mockStore = vi.fn().mockResolvedValue(undefined);

    class FakePasswordCredential {
      data: { id: string; password: string; name?: string };
      constructor(data: { id: string; password: string; name?: string }) {
        this.data = data;
      }
    }

    Object.defineProperty(globalThis, 'navigator', {
      value: { credentials: { get: mockGet, store: mockStore } },
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'window', {
      value: { PasswordCredential: FakePasswordCredential },
      configurable: true,
      writable: true,
    });

    const loaded = await requestSavedPasswordCredential();
    expect(loaded).toEqual({
      found: true,
      username: 'web@osfinance.com.br',
      password: 'WebPassword99',
    });

    const saved = await savePasswordCredential('web@osfinance.com.br', 'WebPassword99', 'Rafael');
    expect(saved).toBe(true);
    expect(mockStore).toHaveBeenCalledTimes(1);
  });
});
