import { normalizeAvatarForStorage } from '../avatars';
import { notifySessionExpired } from '../session';
import {
  markSettingDirty,
  clearSettingDirty,
  isSettingDirty,
  markSyncStart,
  markSyncEnd,
  scheduleDebouncedSync,
} from './syncStatus';

/**
 * Atualiza os dados de personalização de perfil do usuário (nome, avatar, telefone, bio, ocupação)
 * tanto no MongoDB Atlas quanto no estado local.
 */
export async function updateUserProfile(
  profileData: {
    name?: string;
    avatar?: string;
    phone?: string;
    bio?: string;
    occupation?: string;
  },
  options?: { keepalive?: boolean }
): Promise<{ success: boolean; user?: Record<string, unknown>; error?: string }> {
  const normalizedPayload = {
    ...profileData,
    ...(profileData.avatar !== undefined ? { avatar: normalizeAvatarForStorage(profileData.avatar) } : {}),
  };

  const previousRaw = typeof window !== 'undefined' ? localStorage.getItem('user_data') : null;
  const requestStartTs = Date.now();

  try {
    if (typeof window !== 'undefined') {
      const currentUser = previousRaw ? JSON.parse(previousRaw) : {};
      const optimisticUser = { ...currentUser, ...normalizedPayload };
      localStorage.setItem('user_data', JSON.stringify(optimisticUser));
      markSettingDirty('profile');
      window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: optimisticUser }));
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      clearSettingDirty('profile', requestStartTs);
      const local = localStorage.getItem('user_data');
      return { success: true, user: local ? JSON.parse(local) : normalizedPayload };
    }

    markSyncStart();
    const body = JSON.stringify(normalizedPayload);
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body,
      keepalive: Boolean(options?.keepalive && body.length < 60_000),
    });

    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      markSyncEnd(false, 'Sessão expirada. Faça login novamente.');
      return { success: false, error: 'Sessão expirada. Faça login novamente.' };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Se o servidor rejeitou por erro de validação (4xx), reverte o estado local e limpa dirty_profile
      if (res.status >= 400 && res.status < 500 && typeof window !== 'undefined') {
        clearSettingDirty('profile');
        if (previousRaw) {
          localStorage.setItem('user_data', previousRaw);
          window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: JSON.parse(previousRaw) }));
        }
      }
      const errMsg = data.error || 'Erro ao atualizar perfil';
      markSyncEnd(false, errMsg);
      return { success: false, error: errMsg };
    }

    clearSettingDirty('profile', requestStartTs);
    if (data.user && !isSettingDirty('profile')) {
      localStorage.setItem('user_data', JSON.stringify(data.user));
      window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: data.user }));
    }
    markSyncEnd(true);

    return { success: true, user: data.user };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Falha na conexão com o servidor';
    markSyncEnd(false, errMsg);
    return { success: false, error: errMsg };
  }
}

/**
 * Salva o perfil localmente de imediato e agenda sincronização automática (debounced)
 * em nível de módulo — continua sincronizando mesmo se o usuário sair da tela de Configurações.
 */
export function saveProfileAuto(
  profileData: {
    name?: string;
    avatar?: string;
    phone?: string;
    bio?: string;
    occupation?: string;
  },
  delayMs = 450
): void {
  if (typeof window === 'undefined') return;
  const normalizedPayload = {
    ...profileData,
    ...(profileData.avatar !== undefined ? { avatar: normalizeAvatarForStorage(profileData.avatar) } : {}),
  };

  try {
    const previousRaw = localStorage.getItem('user_data');
    const currentUser = previousRaw ? JSON.parse(previousRaw) : {};
    const mergedUser = { ...currentUser, ...normalizedPayload };
    localStorage.setItem('user_data', JSON.stringify(mergedUser));
    markSettingDirty('profile');
    window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: mergedUser }));
  } catch {
    // ignore storage errors
  }

  scheduleDebouncedSync('profile', delayMs, () => {
    try {
      const raw = localStorage.getItem('user_data');
      const parsed = raw ? JSON.parse(raw) : normalizedPayload;
      void updateUserProfile({
        name: parsed.name ?? '',
        avatar: parsed.avatar ?? '',
        phone: parsed.phone ?? '',
        bio: parsed.bio ?? '',
        occupation: parsed.occupation ?? '',
      });
    } catch {
      void updateUserProfile(normalizedPayload);
    }
  });
}

/**
 * Busca o perfil atualizado do usuário no servidor (respeitando edições locais pendentes)
 * e notifica a interface via evento 'user-profile-updated'.
 */
export async function fetchUserProfileFromDatabase(
  token?: string | null
): Promise<Record<string, unknown> | null> {
  if (typeof window === 'undefined') return null;
  try {
    const authToken = token || localStorage.getItem('token');
    if (!authToken || authToken === 'local-offline-mode') return null;

    if (isSettingDirty('profile')) {
      return null;
    }

    const res = await fetch('/api/auth/profile', {
      headers: { Authorization: `Bearer ${authToken}` },
      cache: 'no-store',
    });

    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      return null;
    }
    if (!res.ok) return null;

    const data = await res.json();
    if (!data?.user || typeof data.user !== 'object') return null;

    // Garante que nenhuma edição local começou enquanto a requisição estava em voo
    if (isSettingDirty('profile')) {
      return null;
    }

    localStorage.setItem('user_data', JSON.stringify(data.user));
    clearSettingDirty('profile');
    window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: data.user }));
    return data.user as Record<string, unknown>;
  } catch {
    return null;
  }
}
