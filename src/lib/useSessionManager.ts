import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  SESSION_KEYS, 
  SessionLogoutReason, 
  touchSessionActivity, 
  getSessionInfo, 
  SessionInfo 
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
  const [sessionInfo, setSessionInfo] = useState<SessionInfo>(() => getSessionInfo());

  const onLogoutRef = useRef(onLogout);
  onLogoutRef.current = onLogout;

  const extendSession = useCallback(() => {
    touchSessionActivity(true);
    setShowWarningModal(false);
    // Broadcast to other tabs that session was extended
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
      // Only touch activity if warning modal is not currently blocking
      // (If warning modal is showing, user must explicitly click "Continuar Conectado" or interact with modal)
      if (!showWarningModal) {
        touchSessionActivity(false);
      }
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    events.forEach(eventName => {
      window.addEventListener(eventName, handleUserActivity, { passive: true });
    });

    return () => {
      events.forEach(eventName => {
        window.removeEventListener(eventName, handleUserActivity);
      });
    };
  }, [token, showWarningModal]);

  // Multi-tab synchronization via localStorage events
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      // Another tab logged out
      if (e.key === SESSION_KEYS.TOKEN && !e.newValue) {
        setShowWarningModal(false);
        onLogoutRef.current('manual');
      }
      // Another tab extended the session or had user activity
      if (e.key === 'session_extend_ping' || e.key === SESSION_KEYS.LAST_ACTIVITY) {
        setShowWarningModal(false);
        setSessionInfo(getSessionInfo());
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Inactivity & Max Session Lifetime Checker Loop (every 1 second)
  useEffect(() => {
    if (!token) {
      setShowWarningModal(false);
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const currentInfo = getSessionInfo();
      setSessionInfo(currentInfo);

      const { startTime, lastActivity } = currentInfo;
      const timeoutMinutes = preferences.sessionTimeoutMinutes ?? 30;
      const warningSeconds = preferences.sessionWarningSeconds ?? 60;
      const maxHours = preferences.maxSessionHours ?? 168;

      // 1. Check Absolute Maximum Session Lifetime
      if (startTime && maxHours > 0) {
        const maxMs = maxHours * 3600 * 1000;
        if (now - startTime >= maxMs) {
          setShowWarningModal(false);
          onLogoutRef.current('max_time');
          return;
        }
      }

      // 2. Check Inactivity Timeout
      if (timeoutMinutes > 0 && lastActivity) {
        const timeoutMs = timeoutMinutes * 60 * 1000;
        const warningMs = warningSeconds * 1000;
        const inactiveMs = now - lastActivity;

        if (inactiveMs >= timeoutMs) {
          // Inactivity expired completely
          setShowWarningModal(false);
          onLogoutRef.current('inactivity');
          return;
        }

        if (inactiveMs >= timeoutMs - warningMs) {
          // Within warning period before timeout
          const remainingSecs = Math.max(1, Math.ceil((timeoutMs - inactiveMs) / 1000));
          setCountdownSeconds(remainingSecs);
          setShowWarningModal(true);
        } else {
          // Active again or timeout reset
          setShowWarningModal(false);
        }
      } else {
        setShowWarningModal(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [token, preferences.sessionTimeoutMinutes, preferences.sessionWarningSeconds, preferences.maxSessionHours]);

  return {
    showWarningModal,
    countdownSeconds,
    extendSession,
    forceLogout,
    sessionInfo,
  };
}
