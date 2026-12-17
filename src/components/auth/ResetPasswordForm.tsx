import React from 'react';
import { Eye, EyeOff, Loader2, RotateCcw } from 'lucide-react';
import { AUTH_INPUT_CLASS, AUTH_PRIMARY_BTN_CLASS } from './authConstants';

interface ResetPasswordFormProps {
  email: string;
  resetCode: string;
  onResetCodeChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  confirmPassword: string;
  onConfirmPasswordChange: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  showConfirmPassword: boolean;
  onToggleShowConfirmPassword: () => void;
  isLoading: boolean;
  onResendCode: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ResetPasswordForm({
  email,
  resetCode,
  onResetCodeChange,
  password,
  onPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  showPassword,
  onToggleShowPassword,
  showConfirmPassword,
  onToggleShowConfirmPassword,
  isLoading,
  onResendCode,
  onSubmit,
}: ResetPasswordFormProps) {
  return (
    <form method="post" autoComplete="on" onSubmit={onSubmit} className="space-y-3.5">
      {/* Campo oculto para que o Gerenciador de Senhas do Google associe a nova senha ao e-mail correto */}
      <input
        type="email"
        name="username"
        autoComplete="username"
        value={email}
        readOnly
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />

      <div data-anime-auth-field>
        <input
          id="reset-code"
          name="one-time-code"
          aria-label="Código de 6 dígitos"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={resetCode}
          onChange={(e) => onResetCodeChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
          className={`${AUTH_INPUT_CLASS} font-mono tracking-[0.35em] text-center font-semibold`}
          placeholder="000000"
          required
        />
      </div>

      <div data-anime-auth-field className="relative">
        <input
          id="reset-password"
          name="new-password"
          aria-label="Nova senha"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          className={`${AUTH_INPUT_CLASS} pr-11`}
          placeholder="Nova senha (8+ caracteres, letras e números)"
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

      <div data-anime-auth-field className="relative">
        <input
          id="reset-confirm"
          name="confirm-password"
          aria-label="Confirmar nova senha"
          type={showConfirmPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => onConfirmPasswordChange(e.target.value)}
          className={`${AUTH_INPUT_CLASS} pr-11`}
          placeholder="Repita a nova senha"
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

      <div data-anime-auth-field className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" disabled={isLoading} className={AUTH_PRIMARY_BTN_CLASS}>
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar senha'}
        </button>

        <button
          type="button"
          onClick={onResendCode}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-300 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reenviar código</span>
        </button>
      </div>
    </form>
  );
}
