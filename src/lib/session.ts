import { invalidateSettingsCache } from './settings';
import { COOKIE_SESSION_MARKER, shouldUseHttpOnlyCookieAuth } from './apiBase';
import type { UserProfile } from '../types';

export { COOKIE_SESSION_MARKER };

// Session management utilities for active session tracking and rules
export type SessionLogoutReason = 'inactivity' | 'max_time' | 'server' | 'manual';

export const SESSION_KEYS = {
  TOKEN: 'token',
  USER_DATA: 'user_data',
  START_TIME: 'session_start_time',
  LAST_ACTIVITY: 'session_last_activity',
  LOGOUT_REASON: 'session_logout_reason',
  REMEMBER_ME: 'session_remember_me',
  PING_EVENT: 'session_activity_ping',
} as const;

export interface SessionInfo {
  isLoggedIn: boolean;
  startTime: number | null;
  lastActivity: number | null;
  rememberMe: boolean;
  elapsedMs: number;
}

let lastThrottledActivityUpdate = 0;

/**
 * Fonte única da verdade para identificar o usuário autenticado no cliente.
 */
export function getCurrentUserId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEYS.USER_DATA);
    if (!raw) return null;
    const user = JSON.parse(raw) as Record<string, unknown>;
    const id = user?.id || user?._id || user?.userId;
    return id ? String(id) : null;
  } catch {
    return null;
  }
}

export function getUserScopedStorageKey(baseKey: string): string {
  const userId = getCurrentUserId();
  return userId ? `${baseKey}_${userId}` : baseKey;
}

export function generateClientId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function notifySessionExpired(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('session-expired'));
}

export function resolveStoredSessionToken(rawToken: string): string {
  // Na web, nunca persiste o JWT real no localStorage (o token fica exclusivo no cookie HttpOnly)
  return shouldUseHttpOnlyCookieAuth() ? COOKIE_SESSION_MARKER : rawToken;
}

export function initSession(token: string, user: UserProfile | null | undefined, rememberMe = true): string {
  if (typeof window === 'undefined') return token;

  const now = Date.now();
  const storedToken = resolveStoredSessionToken(token);
  localStorage.setItem(SESSION_KEYS.TOKEN, storedToken);
  if (user) {
    localStorage.setItem(SESSION_KEYS.USER_DATA, JSON.stringify(user));
  }
  localStorage.setItem(SESSION_KEYS.START_TIME, now.toString());
  localStorage.setItem(SESSION_KEYS.LAST_ACTIVITY, now.toString());
  localStorage.setItem(SESSION_KEYS.REMEMBER_ME, rememberMe ? 'true' : 'false');
  localStorage.removeItem(SESSION_KEYS.LOGOUT_REASON);

  // Invalida cache de configurações em memória para carregar as do novo usuário
  invalidateSettingsCache();

  window.dispatchEvent(new CustomEvent('session-updated', { detail: { type: 'login' } }));
  return storedToken;
}

export function touchSessionActivity(force = false): void {
  if (typeof window === 'undefined') return;

  const now = Date.now();
  // Throttle updates to avoid flooding localStorage (throttle to once every 4 seconds)
  if (!force && now - lastThrottledActivityUpdate < 4000) {
    return;
  }

  lastThrottledActivityUpdate = now;
  localStorage.setItem(SESSION_KEYS.LAST_ACTIVITY, now.toString());
  window.dispatchEvent(new CustomEvent('session-activity'));
}

const USER_SCOPED_STORAGE_PREFIXES = [
  'cached_transactions',
  'cached_incomes',
  'financial_notes',
  'future_purchases',
  'future_purchases_base_income',
  'savings_goals',
  'custom_folders',
  'customCategories',
  'customAccounts',
  'user_budgets',
  'appPreferences',
  'dirty_categories',
  'dirty_accounts',
  'dirty_budgets',
  'dirty_preferences',
  'dirty_profile',
  'offline_mutation_queue',
  'finance_os_onboarding_completed',
] as const;

export function clearSession(reason?: SessionLogoutReason): void {
  if (typeof window === 'undefined') return;

  const currentUid = getCurrentUserId();

  if (reason) {
    localStorage.setItem(SESSION_KEYS.LOGOUT_REASON, reason);
  } else {
    localStorage.removeItem(SESSION_KEYS.LOGOUT_REASON);
  }

  localStorage.removeItem(SESSION_KEYS.TOKEN);
  localStorage.removeItem(SESSION_KEYS.USER_DATA);
  localStorage.removeItem(SESSION_KEYS.START_TIME);
  localStorage.removeItem(SESSION_KEYS.LAST_ACTIVITY);
  localStorage.removeItem(SESSION_KEYS.REMEMBER_ME);
  localStorage.removeItem(SESSION_KEYS.PING_EVENT);
  localStorage.removeItem('session_extend_ping');
  localStorage.removeItem('calculatorState');
  localStorage.removeItem('db_online');

  // Limpa TODOS os caches financeiros e dados pessoais do usuário (Item 3 e LGPD Minimização),
  // incluindo chaves de fallback (_default / _guest) usadas por módulos de workspace
  for (const prefix of USER_SCOPED_STORAGE_PREFIXES) {
    localStorage.removeItem(prefix);
    localStorage.removeItem(`${prefix}_default`);
    localStorage.removeItem(`${prefix}_guest`);
    if (currentUid) {
      localStorage.removeItem(`${prefix}_${currentUid}`);
    }
  }

  // Varredura defensiva de chaves residuais associadas ao UID atual
  if (currentUid) {
    const suffix = `_${currentUid}`;
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.endsWith(suffix)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  }

  // Limpa histórico efêmero do chat do assistente financeiro no sessionStorage
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('finance_bot_chat_default');
      if (currentUid) {
        sessionStorage.removeItem(`finance_bot_chat_${currentUid}`);
      }
    }
  } catch {
    // ignore storage errors
  }

  // Limpa cookie HttpOnly de sessão no servidor quando rodando na Web
  if (shouldUseHttpOnlyCookieAuth() && typeof fetch === 'function') {
    void fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
    }).catch(() => {});
  }

  // Invalida cache e cancela timers de sync pendentes ao deslogar
  invalidateSettingsCache();

  // Notifica fila offline e broadcast para abas/componentes
  window.dispatchEvent(new Event('offline-queue-updated'));
  window.dispatchEvent(new CustomEvent('session-updated', { detail: { type: 'logout', reason } }));
}

export async function changeUserPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  const token = typeof window !== 'undefined' ? localStorage.getItem(SESSION_KEYS.TOKEN) : null;
  if (!token) return { success: false, error: 'Sessão não autenticada.' };

  try {
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: UserProfile;
      message?: string;
      error?: string;
    };

    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      return { success: false, error: data.error || 'Sessão expirada. Faça login novamente.' };
    }

    if (!res.ok) {
      return { success: false, error: data.error || 'Não foi possível alterar a senha.' };
    }

    if (typeof data.token === 'string' && data.token) {
      localStorage.setItem(SESSION_KEYS.TOKEN, resolveStoredSessionToken(data.token));
      if (data.user) {
        localStorage.setItem(SESSION_KEYS.USER_DATA, JSON.stringify(data.user));
      }
      window.dispatchEvent(new CustomEvent('session-updated', { detail: { type: 'token-refreshed' } }));
    }

    return { success: true, message: data.message || 'Senha alterada com sucesso!' };
  } catch {
    return { success: false, error: 'Falha de conexão com o servidor.' };
  }
}

export async function logoutAllUserSessions(): Promise<{ success: boolean; message?: string; error?: string }> {
  const token = typeof window !== 'undefined' ? localStorage.getItem(SESSION_KEYS.TOKEN) : null;
  if (!token) return { success: false, error: 'Sessão não autenticada.' };

  try {
    const res = await fetch('/api/auth/logout-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
    if (!res.ok) {
      return { success: false, error: data.error || 'Falha ao encerrar sessões.' };
    }
    return { success: true, message: data.message || 'Todas as sessões foram revogadas.' };
  } catch {
    return { success: false, error: 'Falha de conexão com o servidor.' };
  }
}

export async function deleteUserAccountPermanently(
  password: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  const token = typeof window !== 'undefined' ? localStorage.getItem(SESSION_KEYS.TOKEN) : null;
  if (!token) return { success: false, error: 'Sessão não autenticada.' };

  try {
    const res = await fetch('/api/auth/account', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ password }),
    });
    const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
    if (!res.ok) {
      return { success: false, error: data.error || 'Não foi possível excluir a conta.' };
    }
    clearSession('manual');
    return { success: true, message: data.message || 'Conta e dados excluídos permanentemente.' };
  } catch {
    return { success: false, error: 'Falha de conexão com o servidor.' };
  }
}

export function getSessionLogoutReason(): SessionLogoutReason | null {
  if (typeof window === 'undefined') return null;
  const reason = localStorage.getItem(SESSION_KEYS.LOGOUT_REASON);
  return (reason as SessionLogoutReason) || null;
}

export function clearSessionLogoutReason(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SESSION_KEYS.LOGOUT_REASON);
}

export function getSessionInfo(): SessionInfo {
  if (typeof window === 'undefined') {
    return {
      isLoggedIn: false,
      startTime: null,
      lastActivity: null,
      rememberMe: true,
      elapsedMs: 0,
    };
  }

  const token = localStorage.getItem(SESSION_KEYS.TOKEN);
  const startRaw = localStorage.getItem(SESSION_KEYS.START_TIME);
  const lastActRaw = localStorage.getItem(SESSION_KEYS.LAST_ACTIVITY);
  const remMeRaw = localStorage.getItem(SESSION_KEYS.REMEMBER_ME);

  const parsedStart = startRaw ? parseInt(startRaw, 10) : NaN;
  const parsedLastAct = lastActRaw ? parseInt(lastActRaw, 10) : NaN;
  const startTime = Number.isFinite(parsedStart) ? parsedStart : null;
  const lastActivity = Number.isFinite(parsedLastAct) ? parsedLastAct : null;
  const rememberMe = remMeRaw !== 'false';

  const now = Date.now();
  const elapsedMs = startTime ? Math.max(0, now - startTime) : 0;

  return {
    isLoggedIn: Boolean(token),
    startTime,
    lastActivity,
    rememberMe,
    elapsedMs,
  };
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

export function formatTimeAgo(timestamp: number | null): string {
  if (!timestamp) return 'Agora';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 10) return 'Agora mesmo';
  if (diffSec < 60) return `há ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours}h`;
  return `há ${Math.floor(diffHours / 24)}d`;
}
