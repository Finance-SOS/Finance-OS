import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Moon,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import type { PublicPageSlug } from '../PublicLegalPage';
import type { AuthMode } from './authConstants';

interface AuthTopBarProps {
  mode: AuthMode;
  onSwitchMode: (mode: AuthMode) => void;
  isDark?: boolean;
  onToggleDark?: () => void;
}

export function AuthTopBar({
  mode,
  onSwitchMode,
  isDark,
  onToggleDark,
}: AuthTopBarProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span className="w-9 h-9 rounded-full bg-[#144350] dark:bg-white text-white dark:text-[#144350] flex items-center justify-center shadow-sm shrink-0">
          <Wallet className="w-4.5 h-4.5 stroke-[2.2]" />
        </span>
        <div className="leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-white">
            Finanças
          </span>
          <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#156773] dark:text-teal-300/80">
            FINANCE OS
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {(mode === 'login' || mode === 'register') && (
          <div className="hidden sm:inline-flex items-center p-0.5 rounded-full bg-[#eef4f6] dark:bg-white/6 border border-zinc-200/70 dark:border-white/10">
            <button
              type="button"
              onClick={() => onSwitchMode('login')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#156773] text-[#123842] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-white'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('register')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#156773] text-[#123842] dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-white'
              }`}
            >
              Criar conta
            </button>
          </div>
        )}

        {onToggleDark && (
          <button
            type="button"
            onClick={onToggleDark}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-[#f3f7f8] dark:bg-white/6 border border-zinc-200/80 dark:border-white/10 text-zinc-500 dark:text-zinc-300 hover:text-[#156773] dark:hover:text-teal-300 transition-colors cursor-pointer"
            aria-label={isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            title={isDark ? 'Tema claro' : 'Tema escuro'}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

interface AuthAlertsProps {
  sessionExpiredNotice: string | null;
  onDismissSessionNotice: () => void;
  error: string;
  successMsg: string;
}

export function AuthAlerts({
  sessionExpiredNotice,
  onDismissSessionNotice,
  error,
  successMsg,
}: AuthAlertsProps) {
  return (
    <>
      {sessionExpiredNotice && !error && !successMsg && (
        <div className="mb-4 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
          <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <span className="flex-1 leading-relaxed">{sessionExpiredNotice}</span>
          <button
            type="button"
            onClick={onDismissSessionNotice}
            aria-label="Fechar aviso"
            className="text-amber-700 dark:text-amber-300 hover:opacity-70 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-200 text-xs flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <span className="leading-relaxed">{successMsg}</span>
        </div>
      )}
    </>
  );
}

interface AuthFooterProps {
  mode: AuthMode;
  onSwitchMode: (mode: AuthMode) => void;
  onOpenPublicPage?: (page: PublicPageSlug) => void;
}

export function AuthFooter({
  mode,
  onSwitchMode,
  onOpenPublicPage,
}: AuthFooterProps) {
  return (
    <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-white/8">
      {mode === 'login' && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Ainda não tem uma conta?{' '}
          <button
            type="button"
            onClick={() => onSwitchMode('register')}
            className="font-semibold text-[#156773] dark:text-teal-300 hover:underline cursor-pointer"
          >
            Criar conta gratuita
          </button>
        </p>
      )}

      {mode === 'register' && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Já possui uma conta?{' '}
          <button
            type="button"
            onClick={() => onSwitchMode('login')}
            className="font-semibold text-[#156773] dark:text-teal-300 hover:underline cursor-pointer"
          >
            Entrar
          </button>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-400 dark:text-zinc-500">
        <button
          type="button"
          onClick={() => onOpenPublicPage?.('sobre')}
          className="hover:text-[#156773] dark:hover:text-teal-300 transition-colors cursor-pointer"
        >
          Sobre
        </button>
        <button
          type="button"
          onClick={() => onOpenPublicPage?.('privacidade')}
          className="hover:text-[#156773] dark:hover:text-teal-300 transition-colors cursor-pointer"
        >
          Privacidade
        </button>
        <button
          type="button"
          onClick={() => onOpenPublicPage?.('cookies')}
          className="hover:text-[#156773] dark:hover:text-teal-300 transition-colors cursor-pointer"
        >
          Cookies
        </button>
        <button
          type="button"
          onClick={() => onOpenPublicPage?.('termos')}
          className="hover:text-[#156773] dark:hover:text-teal-300 transition-colors cursor-pointer"
        >
          Termos
        </button>
      </div>
    </div>
  );
}
