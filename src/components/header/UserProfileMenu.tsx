import React from 'react';
import { Bot, Calculator, Compass, LogOut, SettingsIcon, User } from 'lucide-react';
import type { UserProfile } from '../../types';
import type { SettingsTab } from '../Settings';
import type { AppTab } from './headerUtils';

interface UserProfileMenuProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  menuRef: React.RefObject<HTMLDivElement | null>;
  user?: UserProfile | null;
  userDisplayName: string;
  userInitial: string;
  avatarSrc?: string | null;
  onNavigateToSettings?: (tab?: SettingsTab) => void;
  onOpenCalculator?: () => void;
  onOpenBot?: () => void;
  onStartOnboardingTour?: () => void;
  setCurrentTab: (tab: AppTab) => void;
  onLogout: () => void;
}

export function UserProfileMenu({
  isOpen,
  onToggle,
  onClose,
  menuRef,
  user,
  userDisplayName,
  userInitial,
  avatarSrc,
  onNavigateToSettings,
  onOpenCalculator,
  onOpenBot,
  onStartOnboardingTour,
  setCurrentTab,
  onLogout,
}: UserProfileMenuProps) {
  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={onToggle}
        className="w-8 h-8 sm:w-9.5 sm:h-9.5 rounded-full ring-2 ring-white/45 hover:ring-white/80 bg-white/20 text-white flex items-center justify-center text-xs font-bold overflow-hidden transition-all cursor-pointer shadow-sm"
        aria-label="Menu do Perfil"
        aria-expanded={isOpen}
        title={userDisplayName}
      >
        {avatarSrc ? (
          <img src={avatarSrc} alt={userDisplayName} className="w-full h-full object-cover" />
        ) : user ? (
          <span>{userInitial}</span>
        ) : (
          <User className="w-4 h-4" />
        )}
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-(--surface-card) border border-(--border-hairline) shadow-xl shadow-black/15 z-50 p-1.5 animate-in fade-in zoom-in-95 duration-150"
        >
            <div className="px-3 py-2.5 mb-1 border-b border-zinc-100 dark:border-white/8">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {userDisplayName}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                {user?.email || 'Conta ativa'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onNavigateToSettings) onNavigateToSettings('perfil');
                else setCurrentTab('settings');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 cursor-pointer transition-colors"
            >
              <User className="w-3.5 h-3.5 text-zinc-400" />
              <span>Meu perfil</span>
            </button>
            {onOpenBot && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBot();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 cursor-pointer transition-colors"
              >
                <Bot className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Assistente Financeiro</span>
              </button>
            )}
            {onStartOnboardingTour && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartOnboardingTour();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 cursor-pointer transition-colors"
              >
                <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Tutorial guiado</span>
              </button>
            )}
            {onOpenCalculator && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCalculator();
                }}
                className="w-full sm:hidden flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 cursor-pointer transition-colors"
              >
                <Calculator className="w-3.5 h-3.5 text-zinc-400" />
                <span>Calculadora rápida</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onNavigateToSettings) onNavigateToSettings('aparencia');
                else setCurrentTab('settings');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 cursor-pointer transition-colors"
            >
              <SettingsIcon className="w-3.5 h-3.5 text-zinc-400" />
              <span>Aparência e preferências</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors mt-0.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair da conta</span>
            </button>
        </div>
      )}
    </div>
  );
}
