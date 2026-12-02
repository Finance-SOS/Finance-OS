import { useState, useEffect, useCallback } from 'react';
import { applyPreferences, triggerThemeTransition } from '../lib/settings';

export function useAppTheme() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme');
      if (stored === 'dark') return true;
      if (stored === 'light') return false;
      return (
        document.documentElement.classList.contains('dark') ||
        window.matchMedia('(prefers-color-scheme: dark)').matches
      );
    }
    return false;
  });

  const handleToggleDark = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  useEffect(() => {
    applyPreferences();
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
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  return {
    isDark,
    setIsDark,
    handleToggleDark,
  };
}
