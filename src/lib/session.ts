import { invalidateSettingsCache } from './settings';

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

export function initSession(token: string, user: any, rememberMe = true) {
  if (typeof window === 'undefined') return;

  const now = Date.now();
  localStorage.setItem(SESSION_KEYS.TOKEN, token);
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

export function clearSession(reason?: SessionLogoutReason): void {
  if (typeof window === 'undefined') return;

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
  localStorage.removeItem('cached_transactions');
  localStorage.removeItem('cached_incomes');
  localStorage.removeItem('custom_folders');
  localStorage.removeItem('future_purchases_base_income');
  localStorage.removeItem('db_online');

  // Invalida cache de configurações em memória ao deslogar
  invalidateSettingsCache();

  // Broadcast to other tabs & within current tab
  window.dispatchEvent(new CustomEvent('session-updated', { detail: { type: 'logout', reason } }));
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

  const startTime = startRaw ? parseInt(startRaw, 10) : null;
  const lastActivity = lastActRaw ? parseInt(lastActRaw, 10) : null;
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
  if (ms <= 0) return '0s';

  const totalSeconds = Math.floor(ms / 1000);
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
  if (!timestamp) return 'Nunca';

  const elapsed = Math.max(0, Date.now() - timestamp);
  const seconds = Math.floor(elapsed / 1000);

  if (seconds < 5) return 'agora mesmo';
  if (seconds < 60) return `há ${seconds} segundos`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;

  const days = Math.floor(hours / 24);
  return `há ${days} d`;
}
