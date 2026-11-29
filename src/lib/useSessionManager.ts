import { useState, useEffect, useCallback, useRef } from 'react';
import {
  SESSION_KEYS,
  SessionLogoutReason,
  touchSessionActivity,
  getSessionInfo,
} from './session';
import { AppPreferences } from './settings';

interface UseSessionManagerProps {
  token: string | null;
  preferences: AppPreferences;
  onLogout: (reason: SessionLogoutReason) => void;
}

export function useSessionManager({ token, preferences, onLogout }: UseSessionManagerProps) {
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(60);

  const onLogoutRef = useRef(onLogout);
  onLogoutRef.current = onLogout;

  const extendSession = useCallback(() => {
    touchSessionActivity(true);
    setShowWarningModal(false);
    try {
      localStorage.setItem('session_extend_ping', Date.now().toString());
    } catch {
      // ignore
    }
  }, []);

  const forceLogout = useCallback((reason: SessionLogoutReason = 'manual') => {
    setShowWarningModal(false);
    onLogoutRef.current(reason);
  }, []);

  // Monitor user activity across DOM events
  useEffect(() => {
    if (!token) return;

    const handleUserActivity = () => {
      if (!showWarningModal) {
        touchSessionActivity(false);
      }
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    events.forEach((eventName) => {
      window.addEventListener(eventName, handleUserActivity, { passive: true });
    });

    return () => {
      events.forEach((eventName) => {
        window.removeEventListener(eventName, handleUserActivity);
      });
    };
  }, [token, showWarningModal]);

  // Multi-tab synchronization & global 401 session-expired listener
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === SESSION_KEYS.TOKEN && !e.newValue) {
        setShowWarningModal(false);
        onLogoutRef.current('manual');
      }
      if (e.key === 'session_extend_ping' || e.key === SESSION_KEYS.LAST_ACTIVITY) {
        setShowWarningModal((prev) => (prev ? false : prev));
      }
    };

    const handleSessionExpired = () => {
      setShowWarningModal(false);
      onLogoutRef.current('server');
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('session-expired', handleSessionExpired);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('session-expired', handleSessionExpired);
    };
  }, []);

  // Inactivity & Max Session Lifetime Checker Loop (zero re-renders unless warning modal is active)
  useEffect(() => {
    if (!token) {
      setShowWarningModal(false);
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const { startTime, lastActivity } = getSessionInfo();
      const timeoutMinutes = preferences.sessionTimeoutMinutes ?? 30;
      const warningSeconds = preferences.sessionWarningSeconds ?? 60;
      const maxHours = preferences.maxSessionHours ?? 168;

      if (startTime && maxHours > 0) {
        const maxMs = maxHours * 3600 * 1000;
        if (now - startTime >= maxMs) {
          setShowWarningModal(false);
          onLogoutRef.current('max_time');
          return;
        }
      }

      if (timeoutMinutes > 0 && lastActivity) {
        const timeoutMs = timeoutMinutes * 60 * 1000;
        const warningMs = warningSeconds * 1000;
        const inactiveMs = now - lastActivity;

        if (inactiveMs >= timeoutMs) {
          setShowWarningModal(false);
          onLogoutRef.current('inactivity');
          return;
        }

        if (inactiveMs >= timeoutMs - warningMs) {
          const remainingSecs = Math.max(1, Math.ceil((timeoutMs - inactiveMs) / 1000));
          setCountdownSeconds((prev) => (prev === remainingSecs ? prev : remainingSecs));
          setShowWarningModal((prev) => (prev ? prev : true));
        } else {
          setShowWarningModal((prev) => (prev ? false : prev));
        }
      } else {
        setShowWarningModal((prev) => (prev ? false : prev));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    token,
    preferences.sessionTimeoutMinutes,
    preferences.sessionWarningSeconds,
    preferences.maxSessionHours,
  ]);

  return {
    showWarningModal,
    countdownSeconds,
    extendSession,
    forceLogout,
  };
}
