import React from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { AUTH_INPUT_CLASS, AUTH_PRIMARY_BTN_CLASS } from './authConstants';

interface LoginFormProps {
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  rememberMe: boolean;
  onRememberMeChange: (checked: boolean) => void;
  isLoading: boolean;
  onForgotPassword: () => void;
  onSubmit: (e: React.FormEvent) => void;
  showGooglePasswordButton?: boolean;
  onUseGooglePasswordManager?: () => void;
}

export function LoginForm({
  email,
  onEmailChange,
  password,
  onPasswordChange,
  showPassword,
  onToggleShowPassword,
  rememberMe,
  onRememberMeChange,
  isLoading,
  onForgotPassword,
  onSubmit,
  showGooglePasswordButton = false,
  onUseGooglePasswordManager,
}: LoginFormProps) {
  return (
    <form method="post" autoComplete="on" onSubmit={onSubmit} className="space-y-3.5">
      <div data-anime-auth-field className="space-y-1.5">
        <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
          E-mail
        </label>
        <input
          id="auth-email"
          name="username"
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

      <div data-anime-auth-field className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Senha
          </label>
          <button
            type="button"
            onClick={onForgotPassword}
            className="text-[11.5px] font-medium text-indigo-600 dark:text-indigo-300 hover:underline transition-colors cursor-pointer"
          >
            Esqueceu a senha?
          </button>
        </div>
        <div className="relative">
          <input
            id="auth-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            className={`${AUTH_INPUT_CLASS} pr-11`}
            placeholder="Digite sua senha"
            required
            minLength={6}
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
      </div>

      <div data-anime-auth-field className="flex items-center justify-between pt-0.5 pb-1.5">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => onRememberMeChange(e.target.checked)}
            className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-indigo-600 cursor-pointer"
          />
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Manter conectado</span>
        </label>
      </div>

      <div data-anime-auth-field className="space-y-2.5">
        <button
          type="submit"
          disabled={isLoading}
          className={`${AUTH_PRIMARY_BTN_CLASS} group`}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Entrar no painel</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </>
          )}
        </button>

        {showGooglePasswordButton && onUseGooglePasswordManager && (
          <button
            type="button"
            onClick={onUseGooglePasswordManager}
            disabled={isLoading}
            className="w-full h-11 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) hover:bg-(--surface-elevated) text-zinc-700 dark:text-zinc-200 text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <KeyRound className="w-4 h-4 text-indigo-600 dark:text-indigo-300" />
            <span>Usar senha salva no Google</span>
          </button>
        )}
      </div>
    </form>
  );
}
