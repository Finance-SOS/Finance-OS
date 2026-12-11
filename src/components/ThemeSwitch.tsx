import React from 'react';
import { Sun, Moon } from 'lucide-react';

interface ThemeSwitchProps {
  isDark: boolean;
  onToggle: () => void;
  variant?: 'default' | 'glass';
}

export const ThemeSwitch: React.FC<ThemeSwitchProps> = ({ isDark, onToggle, variant = 'default' }) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
      title={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
      className={
        variant === 'glass'
          ? 'w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white/12 hover:bg-white/22 border border-white/20 text-white/90 hover:text-white backdrop-blur-md transition-colors cursor-pointer shrink-0'
          : 'w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer shrink-0'
      }
    >
      {isDark ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
    </button>
  );
};

export default ThemeSwitch;
