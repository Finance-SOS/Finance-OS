import React, { useState, useRef, useEffect } from 'react';
import type { UserProfile } from '../types';
import type { PublicPageSlug } from './PublicLegalPage';
import {
  ArrowLeft,
  ArrowRight,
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
  Landmark,
  ShieldCheck,
  Bell,
  Sparkles,
  TrendingUp,
  Smartphone,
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

async function fetchAuthWith503Retry(url: string, init: RequestInit): Promise<Response> {
  let res = await fetch(url, { cache: 'no-store', ...init });
  if (res.status === 503) {
    await new Promise((resolve) => setTimeout(resolve, 650));
    res = await fetch(url, { cache: 'no-store', ...init });
  }
  return res;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

const PREVIEW_SPARK_BARS = [36, 44, 52, 48, 62, 58, 72, 68, 82, 92, 98];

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
      const response = await fetchAuthWith503Retry('/api/auth/forgot-password', {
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
      const response = await fetchAuthWith503Retry('/api/auth/reset-password', {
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
      const response = await fetchAuthWith503Retry('/api/auth/register', {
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
      const response = await fetchAuthWith503Retry('/api/auth/login', {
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
    'block w-full h-11 px-4 text-[13.5px] rounded-2xl bg-[#f6f9fa] dark:bg-white/[0.04] border border-zinc-200/90 dark:border-white/10 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[#156773] dark:focus:border-teal-400 focus:ring-2 focus:ring-[#156773]/20 dark:focus:ring-teal-400/20 transition-all';

  const primaryBtnClass =
    'w-full sm:w-auto min-w-36 h-11 px-7 inline-flex items-center justify-center gap-2 rounded-full text-[13px] font-semibold bg-[#156773] hover:bg-[#11545e] active:scale-[0.98] text-white disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer shadow-md shadow-[#156773]/25';

  const headingByMode: Record<AuthMode, { eyebrow: string; title: string; subtitle: string }> = {
    login: {
      eyebrow: 'Acesso à conta',
      title: 'Bem-vindo de volta',
      subtitle: 'Entre para acompanhar seu caixa, faturas, receitas e metas em tempo real.',
    },
    register: {
      eyebrow: 'Nova conta',
      title: 'Comece agora',
      subtitle: 'Gratuito e sincronizado automaticamente entre computador e celular.',
    },
    forgot: {
      eyebrow: 'Recuperação de acesso',
      title: 'Esqueceu sua senha?',
      subtitle: 'Informe seu e-mail cadastrado para receber um código de 6 dígitos.',
    },
    reset: {
      eyebrow: 'Redefinir senha',
      title: 'Defina sua nova senha',
      subtitle: 'Digite o código enviado por e-mail e escolha uma senha segura.',
    },
  };

  return (
    <div className="min-h-dvh w-full relative flex items-center justify-center bg-(--surface-canvas) text-zinc-900 dark:text-zinc-100 p-3 sm:p-6 lg:p-8 antialiased overflow-x-hidden">
      {/* Signature Ocean Teal Atmospheric Backdrop (matches Dashboard & Header) */}
      <div
        aria-hidden="true"
        className="velora-hero-backdrop absolute inset-x-0 top-0 h-90 sm:h-102.5 pointer-events-none z-0"
      />

      {/* Main Split Velora Card */}
      <div className="relative z-10 w-full max-w-270 lg:min-h-162.5 velora-card rounded-[28px] p-3 sm:p-4 shadow-[0_28px_70px_-24px_rgba(11,39,46,0.28)] dark:shadow-[0_28px_70px_-24px_rgba(0,0,0,0.65)] grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
        {/* LEFT COLUMN: Clean Ocean Teal Form */}
        <div className="lg:col-span-6 px-4 sm:px-8 lg:px-10 py-5 sm:py-7 flex flex-col justify-between">
          {/* Top Brand + Theme Toggle */}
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
                    onClick={() => switchMode('login')}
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
                    onClick={() => switchMode('register')}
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

          {/* Center Form Block */}
          <div className="w-full max-w-97.5 mx-auto lg:mx-0 my-7 lg:my-6">
            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-[#156773] dark:hover:text-teal-300 mb-4 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar ao login</span>
              </button>
            )}

            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#eef6f7] dark:bg-teal-950/60 border border-teal-500/20 text-[10.5px] font-semibold uppercase tracking-wider text-[#156773] dark:text-teal-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {headingByMode[mode].eyebrow}
            </span>

            <h1 className="mt-2.5 text-[28px] sm:text-[34px] font-semibold tracking-tight leading-[1.1] text-zinc-950 dark:text-white">
              {headingByMode[mode].title}
            </h1>
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-2 mb-6 leading-relaxed">
              {headingByMode[mode].subtitle}
            </p>

            {/* Alerts */}
            {sessionExpiredNotice && !error && !successMsg && (
              <div className="mb-4 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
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

            {/* LOGIN */}
            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    E-mail
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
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
                      onClick={() => switchMode('forgot')}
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
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-11`}
                      placeholder="Digite sua senha"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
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
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-[#156773] cursor-pointer"
                    />
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">Manter conectado</span>
                  </label>
                </div>

                <button type="submit" disabled={isLoading} className={primaryBtnClass}>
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
                  placeholder="Seu nome completo"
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
                    className={`${inputClass} pr-11`}
                    placeholder="Senha (mín. 8 caracteres, letras e números)"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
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
                    className={`${inputClass} pr-11`}
                    placeholder="Confirme sua senha"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-[#156773] cursor-pointer shrink-0"
                  />
                  <span>
                    Concordo com os{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage?.('termos')}
                      className="font-semibold text-[#156773] dark:text-teal-300 hover:underline cursor-pointer"
                    >
                      Termos de Uso
                    </button>{' '}
                    e a{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage?.('privacidade')}
                      className="font-semibold text-[#156773] dark:text-teal-300 hover:underline cursor-pointer"
                    >
                      Política de Privacidade
                    </button>
                    .
                  </span>
                </label>

                <button type="submit" disabled={isLoading} className={primaryBtnClass}>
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

                <button type="submit" disabled={isLoading} className={primaryBtnClass}>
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
                  className={`${inputClass} font-mono tracking-[0.35em] text-center font-semibold`}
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
                    className={`${inputClass} pr-11`}
                    placeholder="Nova senha (8+ caracteres, letras e números)"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="relative">
                  <input
                    id="reset-confirm"
                    aria-label="Confirmar nova senha"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                    placeholder="Repita a nova senha"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button type="submit" disabled={isLoading} className={primaryBtnClass}>
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar senha'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleForgotPassword()}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-[#156773] dark:hover:text-teal-300 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reenviar código</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Bottom Account Switch + Legal Links */}
          <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-white/8">
            {mode === 'login' && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Ainda não tem uma conta?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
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
                  onClick={() => switchMode('login')}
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
        </div>

        {/* RIGHT COLUMN: Ocean Teal Finance OS Bento Showcase Panel */}
        <div className="hidden lg:flex lg:col-span-6 relative rounded-[22px] overflow-hidden velora-dark-feature text-white p-8 xl:p-9 flex-col justify-between min-h-147.5">
          {/* Subtle Ambient Glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-teal-300/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl"
          />

          {/* Top Live Pill + Headline */}
          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 backdrop-blur-md text-[11px] font-medium text-white/90">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              <span>Ao vivo</span>
              <span className="text-white/40">•</span>
              <span>Painel Ocean Teal</span>
            </div>

            <div>
              <h2 className="text-[26px] xl:text-[30px] font-normal tracking-tight leading-[1.15] text-white">
                Seu caixa, faturas e metas em total clareza.
              </h2>
              <p className="text-xs xl:text-[13px] text-white/75 mt-2.5 leading-relaxed max-w-md">
                Acompanhe receitas no vencimento, quite compras parceladas com desconto e receba alertas antes de cada vencimento.
              </p>
            </div>
          </div>

          {/* Center Frosted Glass Bento Preview */}
          <div className="relative z-10 my-6 space-y-3">
            {/* Glass Card 1: Caixa Atual + Sparkline */}
            <div className="rounded-2xl bg-white/11 border border-white/18 backdrop-blur-md p-4 shadow-lg shadow-black/15">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                    <Landmark className="w-4 h-4 text-emerald-200" />
                  </span>
                  <div>
                    <p className="text-[11px] font-medium text-white/75 leading-none">Caixa atual</p>
                    <p className="text-[10px] text-white/50 mt-1">Saldo real acumulado</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-100 text-[10.5px] font-semibold font-mono-numbers">
                  <TrendingUp className="w-3 h-3" />
                  +24% livre
                </span>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-2xl font-medium tracking-tight font-mono-numbers text-white">
                    R$ 6.840,00
                  </p>
                  <p className="text-[11px] text-white/65 mt-0.5">
                    Receitas vencidas menos faturas pagas
                  </p>
                </div>

                <div className="flex items-end gap-0.75 h-9 shrink-0 select-none" aria-hidden="true">
                  {PREVIEW_SPARK_BARS.map((h, i) => (
                    <span
                      key={i}
                      className={`w-0.75 rounded-full ${
                        i >= PREVIEW_SPARK_BARS.length - 3 ? 'bg-emerald-300' : 'bg-white/35'
                      }`}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Glass Row 2: Two Mini Bento Tiles */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-white/80 font-medium">Quitação do mês</span>
                  <span className="font-mono-numbers font-semibold text-teal-200">86%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
                  <div className="h-full w-[86%] rounded-full bg-linear-to-r from-teal-400 to-emerald-300" />
                </div>
                <p className="text-[10.5px] text-white/60 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-300 shrink-0" />
                  <span>12 de 14 faturas pagas</span>
                </p>
              </div>

              <div className="rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-white/80 font-medium">Alertas ativos</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[9.5px] font-semibold">
                    Em dia
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10.5px] text-white/75">
                  <span className="w-6 h-6 rounded-lg bg-white/12 flex items-center justify-center shrink-0">
                    <Bell className="w-3 h-3 text-teal-200" />
                  </span>
                  <span className="leading-snug">Vencimentos & baixa automática</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom 3 Feature Pills */}
          <div className="relative z-10 pt-4 border-t border-white/12 grid grid-cols-3 gap-2 text-[11px] text-white/80">
            <div className="flex items-center gap-1.5 min-w-0">
              <Smartphone className="w-3.5 h-3.5 text-teal-200 shrink-0" />
              <span className="truncate">Desktop ↔ Mobile</span>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate">Quitação rápida</span>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-200 shrink-0" />
              <span className="truncate">Seguro & LGPD</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
