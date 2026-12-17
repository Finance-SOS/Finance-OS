import React from 'react';
import { Loader2 } from 'lucide-react';
import { AUTH_INPUT_CLASS, AUTH_PRIMARY_BTN_CLASS } from './authConstants';

interface ForgotPasswordFormProps {
  email: string;
  onEmailChange: (value: string) => void;
  isLoading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function ForgotPasswordForm({
  email,
  onEmailChange,
  isLoading,
  onSubmit,
}: ForgotPasswordFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div data-anime-auth-field>
        <input
          id="forgot-email"
          aria-label="E-mail cadastrado"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          className={AUTH_INPUT_CLASS}
          placeholder="seuemail@exemplo.com"
          required
        />
      </div>

      <div data-anime-auth-field>
        <button type="submit" disabled={isLoading} className={AUTH_PRIMARY_BTN_CLASS}>
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enviar código'}
        </button>
      </div>
    </form>
  );
}
