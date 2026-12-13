import { registerPlugin } from '@capacitor/core';
import { isNativeAndroid } from './nativeAndroid';

export interface SavedPasswordResult {
  found: boolean;
  username?: string;
  password?: string;
  cancelled?: boolean;
}

interface GooglePasswordManagerPlugin {
  getPassword(): Promise<SavedPasswordResult>;
  savePassword(options: { username: string; password: string }): Promise<{ saved: boolean }>;
}

const GooglePasswordManager = registerPlugin<GooglePasswordManagerPlugin>('GooglePasswordManager');

interface BrowserPasswordCredentialCtor {
  new (data: { id: string; password: string; name?: string }): Credential;
}

interface BrowserPasswordCredential extends Credential {
  id: string;
  password?: string;
}

export function isNativePasswordManagerSupported(): boolean {
  return isNativeAndroid();
}

/**
 * Solicita uma credencial salva ao Gerenciador de Senhas do Google.
 * - No APK Android: abre o modal nativo do Android Credential Manager (`androidx.credentials`).
 * - Na Web (Chrome/Edge): usa a Credential Management API quando disponível.
 */
export async function requestSavedPasswordCredential(): Promise<SavedPasswordResult> {
  if (isNativeAndroid()) {
    try {
      const result = await GooglePasswordManager.getPassword();
      if (result?.found && result.username && result.password) {
        return {
          found: true,
          username: result.username,
          password: result.password,
        };
      }
      return { found: false, cancelled: Boolean(result?.cancelled) };
    } catch {
      return { found: false };
    }
  }

  if (typeof navigator !== 'undefined' && navigator.credentials?.get) {
    try {
      const cred = (await navigator.credentials.get({
        password: true,
        mediation: 'optional',
      } as CredentialRequestOptions)) as BrowserPasswordCredential | null;

      if (cred && cred.type === 'password' && cred.id && cred.password) {
        return {
          found: true,
          username: cred.id,
          password: cred.password,
        };
      }
    } catch {
      // Navegador sem suporte ou operação cancelada
    }
  }

  return { found: false };
}

/**
 * Oferece salvar/atualizar a senha no Gerenciador de Senhas do Google após login,
 * cadastro ou redefinição bem-sucedida.
 */
export async function savePasswordCredential(
  username: string,
  password: string,
  name?: string
): Promise<boolean> {
  const cleanUser = username.trim();
  if (!cleanUser || !password) return false;

  if (isNativeAndroid()) {
    try {
      const res = await GooglePasswordManager.savePassword({
        username: cleanUser,
        password,
      });
      return Boolean(res?.saved);
    } catch {
      return false;
    }
  }

  if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.credentials?.store) {
    const PasswordCredentialCtor = (window as unknown as { PasswordCredential?: BrowserPasswordCredentialCtor })
      .PasswordCredential;
    if (typeof PasswordCredentialCtor === 'function') {
      try {
        const cred = new PasswordCredentialCtor({
          id: cleanUser,
          password,
          ...(name ? { name } : {}),
        });
        await navigator.credentials.store(cred);
        return true;
      } catch {
        return false;
      }
    }
  }

  return false;
}
