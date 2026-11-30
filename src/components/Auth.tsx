import React, { useState, useRef, useEffect } from 'react';
import type { UserProfile } from '../types';
import type { PublicPageSlug } from './PublicLegalPage';
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Clock,
  X,
  Sun,
  Moon,
  AlertCircle,
  Wallet,
} from 'lucide-react';
import { getSessionLogoutReason, clearSessionLogoutReason } from '../lib/session';
import { APP_INFO } from '../lib/constants';

interface AuthProps {
  onLogin: (token: string, user: UserProfile, rememberMe?: boolean) => void;
  isDark?: boolean;
  onToggleDark?: () => void;
  onOpenPublicPage?: (page: PublicPageSlug) => void;
}

async function parseJsonSafe(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return { error: `Resposta inesperada do servidor (HTTP ${response.status}).` };
  }
}

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export function Auth({ onLogin, isDark, onToggleDark, onOpenPublicPage }: AuthProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  // LGPD Art. 7º, I / Art. 8º: consentimento deve ser livre e opt-in (nunca pré-marcado)
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(() => {
    const reason = getSessionLogoutReason();
    if (reason === 'inactivity') {
      return 'Sua sessão foi encerrada por inatividade para proteção dos seus dados.';
    }
    if (reason === 'max_time') {
      return 'O tempo limite da sua sessão expirou. Entre novamente para continuar.';
    }
    if (reason === 'server') {
      return 'Sua sessão expirou no servidor. Autentique-se novamente.';
    }
    return null;
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const resetRedirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetRedirectTimerRef.current) clearTimeout(resetRedirectTimerRef.current);
    };
  }, []);

  const clearMessages = () => {
    setError('');
    setSuccessMsg('');
    setSessionExpiredNotice(null);
    clearSessionLogoutReason();
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    clearMessages();
    if (nextMode === 'login') {
      setPassword('');
      setConfirmPassword('');
    }
  };

  const handleForgotPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    clearMessages();

    if (!email) {
      setError('Informe seu e-mail cadastrado.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) {
        throw new Error(String(data.error || 'Falha ao solicitar código de recuperação.'));
      }
      setSuccessMsg(String(data.message || 'Código enviado para o seu e-mail.'));
      setMode('reset');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao solicitar código de recuperação.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!resetCode || resetCode.length !== 6) {
      setError('Informe o código de 6 dígitos recebido por e-mail.');
      return;
    }

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('A nova senha deve ter no mínimo 8 caracteres, incluindo letras e números.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas digitadas não coincidem.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          code: resetCode,
          newPassword: password,
        }),
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) {
        throw new Error(String(data.error || 'Falha ao redefinir senha.'));
      }
      setSuccessMsg('Senha redefinida com sucesso. Conectando...');
      if (resetRedirectTimerRef.current) clearTimeout(resetRedirectTimerRef.current);
      resetRedirectTimerRef.current = setTimeout(() => {
        if (typeof data.token === 'string' && data.user) {
          onLogin(data.token, data.user as UserProfile, rememberMe);
        } else {
          setMode('login');
          setPassword('');
          setConfirmPassword('');
          setResetCode('');
        }
      }, 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao redefinir senha.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('A senha deve ter no mínimo 8 caracteres, incluindo letras e números.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas digitadas não coincidem.');
      return;
    }

    if (!acceptedTerms) {
      setError('Aceite os Termos de Uso e a Política de Privacidade para continuar.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email,
          password,
          rememberMe,
          acceptedTerms: true,
          privacyPolicyVersion: APP_INFO.policyVersion,
        }),
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) {
        throw new Error(String(data.error || 'Falha ao criar conta.'));
      }
      clearSessionLogoutReason();
      onLogin(String(data.token), data.user as UserProfile, rememberMe);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao criar conta.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await parseJsonSafe(response);
      if (!response.ok) {
        throw new Error(String(data.error || 'E-mail ou senha incorretos.'));
      }
      clearSessionLogoutReason();
      onLogin(String(data.token), data.user as UserProfile, rememberMe);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao realizar login.');
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass =
    'block w-full h-11 px-3.5 text-[13.5px] rounded-lg bg-white dark:bg-[#1e1e24] border border-zinc-200 dark:border-zinc-700/80 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#6d3ff2] focus:ring-2 focus:ring-[#6d3ff2]/15 transition-all';

  const headingByMode: Record<AuthMode, { line1: string; line2: string; subtitle: string }> = {
    login: {
      line1: 'Olá,',
      line2: 'Bem-vindo de volta',
      subtitle: 'Que bom ter você de volta ao seu controle financeiro.',
    },
    register: {
      line1: 'Olá,',
      line2: 'Crie sua conta',
      subtitle: 'Gratuito e sincronizado entre computador e celular.',
    },
    forgot: {
      line1: 'Esqueceu',
      line2: 'sua senha?',
      subtitle: 'Informe seu e-mail para receber um código de 6 dígitos.',
    },
    reset: {
      line1: 'Defina sua',
      line2: 'nova senha',
      subtitle: 'Digite o código enviado por e-mail e escolha uma senha forte.',
    },
  };

  return (
    <div className="min-h-screen min-h-[100dvh] w-full flex items-center justify-center bg-[#e7e8ec] dark:bg-[#0e0e11] text-zinc-900 dark:text-zinc-100 p-3 sm:p-6 lg:p-8 antialiased">
      {/* Main Split Card */}
      <div className="w-full max-w-[1040px] lg:min-h-[650px] bg-white dark:bg-[#16161a] rounded-[24px] p-3 sm:p-4 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.14)] dark:shadow-none border border-black/[0.04] dark:border-zinc-800/80 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* LEFT COLUMN: Clean Form */}
        <div className="lg:col-span-6 px-5 sm:px-10 lg:px-14 py-6 sm:py-9 flex flex-col justify-between">
          {/* Top Brand + Subtle Theme Toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#6d3ff2] text-white flex items-center justify-center shadow-xs">
                <Wallet className="w-3.5 h-3.5 stroke-[2.3]" />
              </span>
              <span className="text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                Finanças
              </span>
            </div>

            {onToggleDark && (
              <button
                type="button"
                onClick={onToggleDark}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer"
                aria-label={isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
                title={isDark ? 'Tema claro' : 'Tema escuro'}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
          </div>

          {/* Center Form Block */}
          <div className="w-full max-w-[360px] mx-auto lg:mx-0 my-8 lg:my-6">
            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-[#6d3ff2] mb-4 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar ao login</span>
              </button>
            )}

            <h1 className="text-[32px] sm:text-[38px] font-bold tracking-[-0.03em] leading-[1.08] text-zinc-950 dark:text-zinc-50">
              {headingByMode[mode].line1}
              <br />
              {headingByMode[mode].line2}
            </h1>
            <p className="text-[13px] text-zinc-400 dark:text-zinc-400 mt-3 mb-7 leading-relaxed">
              {headingByMode[mode].subtitle}
            </p>

            {/* Alerts */}
            {sessionExpiredNotice && !error && !successMsg && (
              <div className="mb-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span className="flex-1 leading-relaxed">{sessionExpiredNotice}</span>
                <button
                  type="button"
                  onClick={() => {
                    setSessionExpiredNotice(null);
                    clearSessionLogoutReason();
                  }}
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
                className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-200 text-xs flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span className="leading-relaxed">{successMsg}</span>
              </div>
            )}

            {/* LOGIN */}
            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-3.5">
                <input
                  id="auth-email"
                  aria-label="E-mail"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="seuemail@exemplo.com"
                  required
                />

                <div className="relative">
                  <input
                    id="auth-password"
                    aria-label="Senha"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-10`}
                    placeholder="Sua senha"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 pb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-[#6d3ff2] cursor-pointer"
                    />
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">Manter conectado</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs text-zinc-400 hover:text-[#6d3ff2] transition-colors cursor-pointer"
                  >
                    Esqueceu a senha?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full sm:w-auto min-w-[132px] h-10.5 px-7 inline-flex items-center justify-center gap-2 rounded-lg text-[13px] font-semibold bg-[#6d3ff2] hover:bg-[#5c30dc] active:scale-[0.99] text-white disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer shadow-sm shadow-[#6d3ff2]/25"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Entrar'}
                </button>
              </form>
            )}

            {/* REGISTER */}
            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3">
                <input
                  id="reg-name"
                  aria-label="Nome"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                  placeholder="Seu nome"
                  maxLength={100}
                  required
                />

                <input
                  id="reg-email"
                  aria-label="E-mail"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="seuemail@exemplo.com"
                  required
                />

                <div className="relative">
                  <input
                    id="reg-password"
                    aria-label="Senha"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-10`}
                    placeholder="Senha (mín. 8 caracteres, letras e números)"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="relative">
                  <input
                    id="reg-confirm"
                    aria-label="Confirmar senha"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`${inputClass} pr-10`}
                    placeholder="Confirme sua senha"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <label className="flex items-start gap-2 cursor-pointer select-none pt-1 pb-1.5 text-[11.5px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-[#6d3ff2] cursor-pointer shrink-0"
                  />
                  <span>
                    Concordo com os{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage?.('termos')}
                      className="font-semibold text-[#6d3ff2] hover:underline cursor-pointer"
                    >
                      Termos de Uso
                    </button>{' '}
                    e a{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage?.('privacidade')}
                      className="font-semibold text-[#6d3ff2] hover:underline cursor-pointer"
                    >
                      Política de Privacidade
                    </button>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full sm:w-auto min-w-[152px] h-10.5 px-7 inline-flex items-center justify-center gap-2 rounded-lg text-[13px] font-semibold bg-[#6d3ff2] hover:bg-[#5c30dc] active:scale-[0.99] text-white disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer shadow-sm shadow-[#6d3ff2]/25"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar conta'}
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD */}
            {mode === 'forgot' && (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <input
                  id="forgot-email"
                  aria-label="E-mail cadastrado"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="seuemail@exemplo.com"
                  required
                />

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full sm:w-auto min-w-[160px] h-10.5 px-7 inline-flex items-center justify-center gap-2 rounded-lg text-[13px] font-semibold bg-[#6d3ff2] hover:bg-[#5c30dc] text-white disabled:opacity-60 transition-all cursor-pointer shadow-sm shadow-[#6d3ff2]/25"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enviar código'}
                </button>
              </form>
            )}

            {/* RESET PASSWORD */}
            {mode === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <input
                  id="reset-code"
                  aria-label="Código de 6 dígitos"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={`${inputClass} font-mono tracking-[0.35em] text-center`}
                  placeholder="000000"
                  required
                />

                <div className="relative">
                  <input
                    id="reset-password"
                    aria-label="Nova senha"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-10`}
                    placeholder="Nova senha (8+ caracteres, letras e números)"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <input
                  id="reset-confirm"
                  aria-label="Confirmar nova senha"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClass}
                  placeholder="Repita a nova senha"
                  required
                  minLength={8}
                />

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full sm:w-auto min-w-[152px] h-10.5 px-7 inline-flex items-center justify-center gap-2 rounded-lg text-[13px] font-semibold bg-[#6d3ff2] hover:bg-[#5c30dc] text-white disabled:opacity-60 transition-all cursor-pointer shadow-sm shadow-[#6d3ff2]/25"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar senha'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleForgotPassword()}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-[#6d3ff2] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reenviar código</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Bottom Account Switch + Subtle Legal Links */}
          <div className="space-y-3">
            {mode === 'login' && (
              <p className="text-xs text-zinc-400 dark:text-zinc-500">
                Não tem uma conta?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-semibold text-[#6d3ff2] hover:underline cursor-pointer"
                >
                  Criar conta
                </button>
              </p>
            )}

            {mode === 'register' && (
              <p className="text-xs text-zinc-400 dark:text-zinc-500">
                Já possui uma conta?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#6d3ff2] hover:underline cursor-pointer"
                >
                  Entrar
                </button>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-zinc-400 dark:text-zinc-500 pt-1">
              <button
                type="button"
                onClick={() => onOpenPublicPage?.('sobre')}
                className="hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Sobre
              </button>
              <button
                type="button"
                onClick={() => onOpenPublicPage?.('privacidade')}
                className="hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Privacidade
              </button>
              <button
                type="button"
                onClick={() => onOpenPublicPage?.('cookies')}
                className="hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Cookies
              </button>
              <button
                type="button"
                onClick={() => onOpenPublicPage?.('termos')}
                className="hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Termos
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Rounded Illustrated Artwork Panel */}
        <div className="hidden lg:block lg:col-span-6 relative rounded-[18px] overflow-hidden bg-gradient-to-br from-[#7c8ef7] via-[#9269f7] to-[#a855f7] min-h-[590px]">
          <img
            src="/auth-finance-illustration.jpg"
            alt="Ilustração de controle financeiro pessoal"
            className="w-full h-full object-cover object-center select-none"
          />
        </div>
      </div>
    </div>
  );
}
