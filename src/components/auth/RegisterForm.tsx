import React from 'react';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { PublicPageSlug } from '../PublicLegalPage';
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
  return (
    <form method="post" autoComplete="on" onSubmit={onSubmit} className="space-y-3">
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

      <div className="relative">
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

      <label className="flex items-start gap-2 cursor-pointer select-none pt-1 pb-1.5 text-[11.5px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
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

      <button type="submit" disabled={isLoading} className={AUTH_PRIMARY_BTN_CLASS}>
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <>
            <span>Criar minha conta</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}
