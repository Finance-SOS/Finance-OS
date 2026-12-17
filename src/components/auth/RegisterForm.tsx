import React, { useEffect, useRef } from 'react';
import { animate } from 'animejs';
import { ArrowRight, Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { PublicPageSlug } from '../PublicLegalPage';
import { prefersReducedMotion } from '../../lib/animeEffects';
import { AUTH_INPUT_CLASS, AUTH_PRIMARY_BTN_CLASS } from './authConstants';

interface RegisterFormProps {
  name: string;
  onNameChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  confirmPassword: string;
  onConfirmPasswordChange: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  showConfirmPassword: boolean;
  onToggleShowConfirmPassword: () => void;
  acceptedTerms: boolean;
  onAcceptedTermsChange: (checked: boolean) => void;
  isLoading: boolean;
  onOpenPublicPage?: (page: PublicPageSlug) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function RegisterForm({
  name,
  onNameChange,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  showPassword,
  onToggleShowPassword,
  showConfirmPassword,
  onToggleShowConfirmPassword,
  acceptedTerms,
  onAcceptedTermsChange,
  isLoading,
  onOpenPublicPage,
  onSubmit,
}: RegisterFormProps) {
  const meterRef = useRef<HTMLDivElement>(null);
  const meterBarRef = useRef<HTMLDivElement>(null);

  const hasMinLen = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasMatch = confirmPassword.length > 0 && password === confirmPassword;
  const score = [hasMinLen, hasLetter, hasNumber, password.length >= 12].filter(Boolean).length;
  const strengthPct = password.length === 0 ? 0 : Math.max(20, (score / 4) * 100);
  const strengthColor =
    score >= 4
      ? 'bg-emerald-500'
      : score >= 3
      ? 'bg-indigo-500'
      : score >= 2
      ? 'bg-amber-500'
      : 'bg-rose-500';
  const strengthLabel =
    score >= 4 ? 'Forte' : score >= 3 ? 'Boa' : score >= 2 ? 'Média' : 'Fraca';

  useEffect(() => {
    if (!password || !meterRef.current || prefersReducedMotion()) return;
    const anim = animate(meterRef.current, {
      opacity: [0, 1],
      translateY: [-4, 0],
      duration: 280,
      ease: 'outExpo',
    });
    return () => {
      anim.cancel();
    };
  }, [Boolean(password)]);

  useEffect(() => {
    if (!meterBarRef.current) return;
    if (prefersReducedMotion()) {
      meterBarRef.current.style.width = `${strengthPct}%`;
      return;
    }
    const anim = animate(meterBarRef.current, {
      width: `${strengthPct}%`,
      duration: 320,
      ease: 'outExpo',
    });
    return () => {
      anim.cancel();
    };
  }, [strengthPct]);

  return (
    <form method="post" autoComplete="on" onSubmit={onSubmit} className="space-y-3">
      <div data-anime-auth-field>
        <input
          id="reg-name"
          name="name"
          aria-label="Nome"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          className={AUTH_INPUT_CLASS}
          placeholder="Seu nome completo"
          maxLength={100}
          required
        />
      </div>

      <div data-anime-auth-field>
        <input
          id="reg-email"
          name="username"
          aria-label="E-mail"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="username"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          className={AUTH_INPUT_CLASS}
          placeholder="seuemail@exemplo.com"
          required
        />
      </div>

      <div data-anime-auth-field className="space-y-2">
        <div className="relative">
          <input
            id="reg-password"
            name="new-password"
            aria-label="Senha"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            className={`${AUTH_INPUT_CLASS} pr-11`}
            placeholder="Senha (mín. 8 caracteres, letras e números)"
            required
            minLength={8}
          />
          <button
            type="button"
            onClick={onToggleShowPassword}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
            aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {password.length > 0 && (
          <div ref={meterRef} className="px-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="h-1.5 flex-1 rounded-full bg-zinc-200/80 dark:bg-white/10 overflow-hidden">
                <div
                  ref={meterBarRef}
                  className={`h-full rounded-full transition-colors duration-300 ${strengthColor}`}
                  style={{ width: `${strengthPct}%` }}
                />
              </div>
              <span className="text-[10.5px] font-semibold text-zinc-500 dark:text-zinc-400 shrink-0">
                {strengthLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px]">
              <span
                className={`inline-flex items-center gap-1 transition-colors ${
                  hasMinLen ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                <Check className="w-3 h-3" />
                8+ caracteres
              </span>
              <span
                className={`inline-flex items-center gap-1 transition-colors ${
                  hasLetter && hasNumber
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                <Check className="w-3 h-3" />
                Letras e números
              </span>
              {confirmPassword.length > 0 && (
                <span
                  className={`inline-flex items-center gap-1 transition-colors ${
                    hasMatch ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-rose-500 dark:text-rose-400'
                  }`}
                >
                  <Check className="w-3 h-3" />
                  {hasMatch ? 'Senhas coincidem' : 'Senhas diferentes'}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <div data-anime-auth-field className="relative">
        <input
          id="reg-confirm"
          name="confirm-password"
          aria-label="Confirmar senha"
          type={showConfirmPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => onConfirmPasswordChange(e.target.value)}
          className={`${AUTH_INPUT_CLASS} pr-11`}
          placeholder="Confirme sua senha"
          required
          minLength={8}
        />
        <button
          type="button"
          onClick={onToggleShowConfirmPassword}
          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
          aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
        >
          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      <label
        data-anime-auth-field
        className="flex items-start gap-2 cursor-pointer select-none pt-1 pb-1.5 text-[11.5px] text-zinc-500 dark:text-zinc-400 leading-relaxed"
      >
        <input
          type="checkbox"
          checked={acceptedTerms}
          onChange={(e) => onAcceptedTermsChange(e.target.checked)}
          className="mt-0.5 w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-indigo-600 cursor-pointer shrink-0"
        />
        <span>
          Concordo com os{' '}
          <button
            type="button"
            onClick={() => onOpenPublicPage?.('termos')}
            className="font-semibold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
          >
            Termos de Uso
          </button>{' '}
          e a{' '}
          <button
            type="button"
            onClick={() => onOpenPublicPage?.('privacidade')}
            className="font-semibold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
          >
            Política de Privacidade
          </button>
          .
        </span>
      </label>

      <div data-anime-auth-field>
        <button
          type="submit"
          disabled={isLoading}
          className={`${AUTH_PRIMARY_BTN_CLASS} group`}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Criar minha conta</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
