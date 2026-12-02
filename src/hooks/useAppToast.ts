import { useState, useEffect, useCallback } from 'react';

export type AppToastType = 'success' | 'error';

export interface AppToastState {
  message: string;
  type: AppToastType;
}

export function useAppToast(durationMs = 3000) {
  const [toast, setToast] = useState<AppToastState | null>(null);

  const showToast = useCallback((message: string, type: AppToastType) => {
    setToast({ message, type });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), durationMs);
      return () => clearTimeout(timer);
    }
  }, [toast, durationMs]);

  return {
    toast,
    showToast,
    dismissToast,
  };
}
