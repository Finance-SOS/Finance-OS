import { useState, useEffect, useCallback, type SetStateAction } from 'react';
import { applyPreferences, triggerThemeTransition } from '../lib/settings';

export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_MODE_EVENT = 'app-theme-mode-change';

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function getStoredThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  const stored = localStorage.getItem('theme');
  if (stored === 'dark' || stored === 'light') return stored;
  return 'system';
}

export function setAppThemeMode(mode: ThemeMode): void {
  if (typeof window === 'undefined') return;
  if (mode === 'system') {
    localStorage.removeItem('theme');
  } else {
    localStorage.setItem('theme', mode);
  }
  window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_MODE_EVENT, { detail: mode }));
}

export function useAppTheme() {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => getStoredThemeMode());
  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => getSystemPrefersDark());

  const isDark = themeMode === 'system' ? systemIsDark : themeMode === 'dark';

  const setIsDark = useCallback((value: SetStateAction<boolean>) => {
    setThemeModeState((prevMode) => {
      const currentDark = prevMode === 'system' ? getSystemPrefersDark() : prevMode === 'dark';
      const nextDark = typeof value === 'function' ? value(currentDark) : value;
      const nextMode: ThemeMode = nextDark ? 'dark' : 'light';
      if (typeof window !== 'undefined') {
        localStorage.setItem('theme', nextMode);
        window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_MODE_EVENT, { detail: nextMode }));
      }
      return nextMode;
    });
  }, []);

  const handleToggleDark = useCallback(() => {
    setIsDark((prev) => !prev);
  }, [setIsDark]);

  useEffect(() => {
    applyPreferences();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleThemeEvent = (e: Event) => {
      const custom = e as CustomEvent<ThemeMode | undefined>;
      const nextMode = custom.detail || getStoredThemeMode();
      setThemeModeState(nextMode);
    };

    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setSystemIsDark(e.matches);
    };

    window.addEventListener(THEME_MODE_EVENT, handleThemeEvent);
    media?.addEventListener?.('change', handleMediaChange);

    return () => {
      window.removeEventListener(THEME_MODE_EVENT, handleThemeEvent);
      media?.removeEventListener?.('change', handleMediaChange);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains('dark');
    if (wasDark !== isDark) {
      triggerThemeTransition();
    }
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [isDark]);

  return {
    isDark,
    themeMode,
    setIsDark,
    setThemeMode: setAppThemeMode,
    handleToggleDark,
  };
}
