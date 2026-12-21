import { useEffect, useLayoutEffect, useRef } from 'react';
import { animate } from 'animejs';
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
import {
  animateSlideIndicator,
  prefersReducedMotion,
  pulseElement,
} from '../../lib/animeEffects';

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
  const toggleContainerRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const loginBtnRef = useRef<HTMLButtonElement>(null);
  const registerBtnRef = useRef<HTMLButtonElement>(null);
  const hasMountedPillRef = useRef(false);

  const showModeToggle = mode === 'login' || mode === 'register';

  useLayoutEffect(() => {
    if (!showModeToggle) {
      hasMountedPillRef.current = false;
      return;
    }
    const activeBtn = mode === 'login' ? loginBtnRef.current : registerBtnRef.current;
    const anim = animateSlideIndicator(
      pillRef.current,
      activeBtn,
      toggleContainerRef.current,
      !hasMountedPillRef.current
    );
    hasMountedPillRef.current = true;
    return () => {
      anim?.cancel();
    };
  }, [mode, showModeToggle]);

  useEffect(() => {
    const container = toggleContainerRef.current;
    if (!showModeToggle || !container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      const activeBtn = mode === 'login' ? loginBtnRef.current : registerBtnRef.current;
      animateSlideIndicator(pillRef.current, activeBtn, container, true);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [mode, showModeToggle]);

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span className="w-9 h-9 rounded-full bg-indigo-800 dark:bg-white text-white dark:text-indigo-800 flex items-center justify-center shadow-sm shrink-0 transition-transform duration-300 hover:scale-105">
          <Wallet className="w-4.5 h-4.5 stroke-[2.2]" />
        </span>
        <div className="leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-white">
            Finanças
          </span>
          <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-300/80">
            FINANCE OS
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {showModeToggle && (
          <div
            ref={toggleContainerRef}
            className="relative inline-flex items-center p-0.5 rounded-full bg-(--surface-subtle) border border-(--border-hairline)"
          >
            <span
              ref={pillRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-full bg-white dark:bg-indigo-600 shadow-xs opacity-0"
            />
            <button
              ref={loginBtnRef}
              type="button"
              onClick={() => onSwitchMode('login')}
              className={`relative z-10 px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'text-indigo-900 dark:text-white'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-white'
              }`}
            >
              Entrar
            </button>
            <button
              ref={registerBtnRef}
              type="button"
              onClick={() => onSwitchMode('register')}
              className={`relative z-10 px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'text-indigo-900 dark:text-white'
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
            onClick={(e) => {
              pulseElement(e.currentTarget, 'pop');
              onToggleDark();
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-(--surface-subtle) border border-(--border-hairline) text-zinc-500 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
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
  const errorRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!error || !errorRef.current || prefersReducedMotion()) return;
    const anim = animate(errorRef.current, {
      opacity: [0, 1],
      translateX: [0, -7, 7, -5, 5, -2, 0],
      duration: 420,
      ease: 'outQuad',
    });
    return () => {
      anim.cancel();
    };
  }, [error]);

  useEffect(() => {
    if (!successMsg || !successRef.current || prefersReducedMotion()) return;
    const anim = animate(successRef.current, {
      opacity: [0, 1],
      scale: [0.95, 1],
      translateY: [-6, 0],
      duration: 380,
      ease: 'outBack(1.4)',
    });
    return () => {
      anim.cancel();
    };
  }, [successMsg]);

  useEffect(() => {
    if (!sessionExpiredNotice || !noticeRef.current || prefersReducedMotion()) return;
    const anim = animate(noticeRef.current, {
      opacity: [0, 1],
      translateY: [-8, 0],
      duration: 360,
      ease: 'outExpo',
    });
    return () => {
      anim.cancel();
    };
  }, [sessionExpiredNotice]);

  return (
    <>
      {sessionExpiredNotice && !error && !successMsg && (
        <div
          ref={noticeRef}
          className="mb-4 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2"
        >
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
          ref={errorRef}
          role="alert"
          className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      {successMsg && (
        <div
          ref={successRef}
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
            className="font-semibold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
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
            className="font-semibold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
          >
            Entrar
          </button>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">
        <a
          href="/guias"
          onClick={(e) => {
            e.preventDefault();
            onOpenPublicPage?.('guias');
          }}
          className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline transition-colors"
        >
          Guias Financeiros
        </a>
        <a
          href="/calculadoras"
          onClick={(e) => {
            e.preventDefault();
            onOpenPublicPage?.('calculadoras');
          }}
          className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline transition-colors"
        >
          Calculadoras
        </a>
        <a
          href="/sobre"
          onClick={(e) => {
            e.preventDefault();
            onOpenPublicPage?.('sobre');
          }}
          className="hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
        >
          Sobre
        </a>
        <a
          href="/privacidade"
          onClick={(e) => {
            e.preventDefault();
            onOpenPublicPage?.('privacidade');
          }}
          className="hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
        >
          Privacidade
        </a>
        <a
          href="/cookies"
          onClick={(e) => {
            e.preventDefault();
            onOpenPublicPage?.('cookies');
          }}
          className="hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
        >
          Cookies
        </a>
        <a
          href="/termos"
          onClick={(e) => {
            e.preventDefault();
            onOpenPublicPage?.('termos');
          }}
          className="hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
        >
          Termos
        </a>
      </div>
    </div>
  );
}
