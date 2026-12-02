import React from 'react';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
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
}: LoginFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-3.5">
      <div className="space-y-1.5">
        <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
          E-mail
        </label>
        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          className={AUTH_INPUT_CLASS}
          placeholder="seuemail@exemplo.com"
          required
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Senha
          </label>
          <button
            type="button"
            onClick={onForgotPassword}
            className="text-[11.5px] font-medium text-[#156773] dark:text-teal-300 hover:underline transition-colors cursor-pointer"
          >
            Esqueceu a senha?
          </button>
        </div>
        <div className="relative">
          <input
            id="auth-password"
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

      <div className="flex items-center justify-between pt-0.5 pb-1.5">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => onRememberMeChange(e.target.checked)}
            className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-[#156773] cursor-pointer"
          />
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Manter conectado</span>
        </label>
      </div>

      <button type="submit" disabled={isLoading} className={AUTH_PRIMARY_BTN_CLASS}>
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <>
            <span>Entrar no painel</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}
