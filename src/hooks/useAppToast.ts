import { useState, useEffect, useCallback, useRef } from 'react';

export type AppToastType = 'success' | 'error' | 'info';

export interface AppToastAction {
  label: string;
  onClick: () => void;
}

export interface AppToastState {
  id?: number;
  message: string;
  type: AppToastType;
  action?: AppToastAction;
  durationMs?: number;
}

const ACTION_TOAST_DURATION_MS = 5500;

export function useAppToast(durationMs = 3000) {
  const [toast, setToast] = useState<AppToastState | null>(null);
  const toastSeqRef = useRef(0);

  const showToast = useCallback(
    (message: string, type: AppToastType = 'info', action?: AppToastAction) => {
      const effectiveDuration = action ? ACTION_TOAST_DURATION_MS : durationMs;
      toastSeqRef.current += 1;
      setToast({
        id: toastSeqRef.current,
        message,
        type,
        ...(action ? { action } : {}),
        durationMs: effectiveDuration,
      });
    },
    [durationMs]
  );

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (toast) {
      const effectiveDuration = toast.durationMs ?? (toast.action ? ACTION_TOAST_DURATION_MS : durationMs);
      const timer = setTimeout(() => setToast(null), effectiveDuration);
      return () => clearTimeout(timer);
    }
  }, [toast, durationMs]);

  return {
    toast,
    showToast,
    dismissToast,
  };
}
