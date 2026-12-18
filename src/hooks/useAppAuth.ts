import { useState, useEffect, useCallback, useRef } from 'react';
import {
  syncAllFromDatabase,
  isSettingDirty,
  updateUserProfile,
} from '../lib/settings';
import {
  COOKIE_SESSION_MARKER,
  initSession,
  clearSession,
  type SessionLogoutReason,
} from '../lib/session';
import { shouldUseHttpOnlyCookieAuth } from '../lib/apiBase';
import type { UserProfile } from '../types';

interface UseAppAuthOptions {
  onResetForLogin: () => void;
  onResetForLogout: () => void;
}

export function useAppAuth({ onResetForLogin, onResetForLogout }: UseAppAuthOptions) {
  const onResetForLoginRef = useRef(onResetForLogin);
  onResetForLoginRef.current = onResetForLogin;

  const onResetForLogoutRef = useRef(onResetForLogout);
  onResetForLogoutRef.current = onResetForLogout;

  const freshLoginTokenRef = useRef<string | null>(null);

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const s = localStorage.getItem('user_data');
      return s ? (JSON.parse(s) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const handleLogout = useCallback((reason: SessionLogoutReason = 'manual') => {
    setToken(null);
    setUser(null);
    onResetForLogoutRef.current();
    clearSession(reason);
  }, []);

  const handleManualLogout = useCallback(() => {
    handleLogout('manual');
  }, [handleLogout]);

  const handleSessionExpired = useCallback(() => {
    handleLogout('server');
  }, [handleLogout]);

  const handleLogin = useCallback((newToken: string, userData: UserProfile, rememberMe = true) => {
    const storedToken = initSession(newToken, userData, rememberMe);
    freshLoginTokenRef.current = storedToken;
    setToken(storedToken);
    setUser(userData);
    onResetForLoginRef.current();
    localStorage.setItem('db_online', 'true');
    // syncAllFromDatabase será executado imediatamente pelo useEffect sem /api/auth/verify redundante
  }, []);

  useEffect(() => {
    if (!token) {
      localStorage.removeItem('token');
      localStorage.removeItem('user_data');
      setUser(null);
      return;
    }

    if (token === 'local-offline-mode') {
      handleLogout('manual');
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    localStorage.setItem('token', token);

    // Logo após login/registro, já temos { token, user } frescos do servidor: pula /api/auth/verify redundante
    if (freshLoginTokenRef.current === token) {
      freshLoginTokenRef.current = null;
      localStorage.setItem('db_online', 'true');
      syncAllFromDatabase(token).catch(() => {});
      return () => {
        cancelled = true;
        controller.abort();
      };
    }

    // Dispara syncAllFromDatabase em paralelo com /api/auth/verify para aplicar configurações imediatamente
    const canSyncInParallel = !shouldUseHttpOnlyCookieAuth() || token === COOKIE_SESSION_MARKER;
    if (canSyncInParallel) {
      syncAllFromDatabase(token).catch(() => {});
    }

    const verifyAuth = async () => {
      const headers: Record<string, string> =
        token === COOKIE_SESSION_MARKER ? {} : { Authorization: `Bearer ${token}` };
      let res = await fetch('/api/auth/verify', {
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
        signal: controller.signal,
      });
      if (res.status === 503 && !cancelled) {
        await new Promise((resolve) => setTimeout(resolve, 650));
        if (cancelled) return res;
        res = await fetch('/api/auth/verify', {
          headers,
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        });
      }
      return res;
    };

    verifyAuth()
      .then((res) => {
        if (cancelled) return null;
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          const authErr = new Error('Invalid token') as Error & { isAuthError?: boolean };
          authErr.isAuthError = true;
          throw authErr;
        }
        if (!res.ok) throw new Error('Server temporarily unavailable');
        return res.json() as Promise<{ user?: UserProfile }>;
      })
      .then((data) => {
        if (cancelled || !data) return;
        if (data.user) {
          if (isSettingDirty('profile')) {
            try {
              const localRaw = localStorage.getItem('user_data');
              const localUser = localRaw ? (JSON.parse(localRaw) as UserProfile) : null;
              if (localUser) {
                const mergedUser: UserProfile = { ...data.user, ...localUser };
                setUser(mergedUser);
                localStorage.setItem('user_data', JSON.stringify(mergedUser));
                updateUserProfile({
                  name: mergedUser.name,
                  avatar: mergedUser.avatar,
                  phone: mergedUser.phone,
                  bio: mergedUser.bio,
                  occupation: mergedUser.occupation,
                }).catch(() => {});
              } else {
                setUser(data.user);
                localStorage.setItem('user_data', JSON.stringify(data.user));
              }
            } catch {
              setUser(data.user);
              localStorage.setItem('user_data', JSON.stringify(data.user));
            }
          } else {
            setUser(data.user);
            localStorage.setItem('user_data', JSON.stringify(data.user));
          }
        }
        // Migração transparente na web: após o servidor emitir o cookie HttpOnly no /verify,
        // remove qualquer JWT antigo que estivesse em localStorage
        let activeSessionToken = token;
        if (shouldUseHttpOnlyCookieAuth() && token !== COOKIE_SESSION_MARKER) {
          localStorage.setItem('token', COOKIE_SESSION_MARKER);
          freshLoginTokenRef.current = COOKIE_SESSION_MARKER;
          setToken(COOKIE_SESSION_MARKER);
          activeSessionToken = COOKIE_SESSION_MARKER;
        }
        localStorage.setItem('db_online', 'true');
        if (!canSyncInParallel || activeSessionToken !== token) {
          // Sincronização única de todas as tabelas ao iniciar/migrar sessão
          syncAllFromDatabase(activeSessionToken).catch(() => {});
        }
      })
      .catch((err: Error & { isAuthError?: boolean }) => {
        if (cancelled || err?.name === 'AbortError') return;
        if (err?.isAuthError) {
          handleLogout('server');
        } else {
          localStorage.setItem('db_online', 'false');
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [token, handleLogout]);

  useEffect(() => {
    const handleProfileUpdate = (e: Event) => {
      const custom = e as CustomEvent<UserProfile | undefined>;
      const updated =
        custom.detail ||
        (() => {
          try {
            const raw = localStorage.getItem('user_data');
            return raw ? (JSON.parse(raw) as UserProfile) : null;
          } catch {
            return null;
          }
        })();
      if (updated) {
        setUser(updated);
      }
    };
    const handleSessionUpdated = (e: Event) => {
      const custom = e as CustomEvent<{ type?: string } | undefined>;
      if (custom.detail?.type === 'token-refreshed') {
        const refreshedToken = localStorage.getItem('token');
        if (refreshedToken) {
          setToken(refreshedToken);
        }
        try {
          const raw = localStorage.getItem('user_data');
          if (raw) {
            setUser(JSON.parse(raw) as UserProfile);
          }
        } catch {
          // ignore malformed localStorage
        }
      }
    };
    window.addEventListener('user-profile-updated', handleProfileUpdate);
    window.addEventListener('session-updated', handleSessionUpdated);
    return () => {
      window.removeEventListener('user-profile-updated', handleProfileUpdate);
      window.removeEventListener('session-updated', handleSessionUpdated);
    };
  }, []);

  return {
    token,
    user,
    setUser,
    handleLogin,
    handleLogout,
    handleManualLogout,
    handleSessionExpired,
  };
}
