import React from 'react';
import { Sun, Moon } from 'lucide-react';

interface ThemeSwitchProps {
  isDark: boolean;
  onToggle: () => void;
}

export const ThemeSwitch: React.FC<ThemeSwitchProps> = ({ isDark, onToggle }) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
      title={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
      className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2a2d37] text-indigo-600 dark:text-amber-400 hover:bg-zinc-50 dark:hover:bg-[#20242c] hover:border-zinc-300 dark:hover:border-[#363a47] shadow-2xs dark:shadow-none transition-colors cursor-pointer shrink-0"
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
};

export default ThemeSwitch;
