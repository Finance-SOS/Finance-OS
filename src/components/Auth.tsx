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
    'block w-full h-11 px-3.5 text-[14px] rounded-lg bg-white dark:bg-[#141412] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-200 transition-colors';

  const headingByMode: Record<AuthMode, { title: string; subtitle: string }> = {
    login: {
      title: 'Bem-vindo de volta.',
      subtitle: 'Entre com seu e-mail e senha para abrir seu livro financeiro.',
    },
    register: {
      title: 'Crie sua conta.',
      subtitle: 'Gratuito, com seus lançamentos sincronizados entre computador e celular.',
    },
    forgot: {
      title: 'Recuperar acesso.',
      subtitle: 'Enviaremos um código temporário de 6 dígitos para o seu e-mail.',
    },
    reset: {
      title: 'Nova senha.',
      subtitle: 'Digite o código enviado por e-mail e escolha uma senha forte.',
    },
  };

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col bg-(--surface-canvas) text-zinc-900 dark:text-zinc-100 antialiased">
      {/* Minimal Editorial Top Bar */}
      <header className="w-full border-b border-zinc-200/80 dark:border-zinc-800/80 bg-(--surface-sidebar)/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-md border border-zinc-900 dark:border-zinc-200 flex items-center justify-center font-editorial text-lg leading-none text-zinc-900 dark:text-zinc-100 select-none">
              F
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Finanças
            </span>
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            <nav className="hidden sm:flex items-center gap-5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <button
                type="button"
                onClick={() => onOpenPublicPage?.('sobre')}
                className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                Sobre
              </button>
              <button
                type="button"
                onClick={() => onOpenPublicPage?.('privacidade')}
                className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                Privacidade
              </button>
              <button
                type="button"
                onClick={() => onOpenPublicPage?.('cookies')}
                className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                Cookies
              </button>
              <button
                type="button"
                onClick={() => onOpenPublicPage?.('termos')}
                className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                Termos
              </button>
            </nav>

            {onToggleDark && (
              <button
                type="button"
                onClick={onToggleDark}
                className="w-8.5 h-8.5 rounded-lg flex items-center justify-center border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#181715] text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors cursor-pointer"
                aria-label={isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
                title={isDark ? 'Tema claro' : 'Tema escuro'}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Centered Editorial Form */}
      <main className="flex-1 flex flex-col justify-center px-5 sm:px-6 py-10 sm:py-14">
        <div className="w-full max-w-[410px] mx-auto">
          <div className="mb-7">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-400 dark:text-zinc-500 mb-2">
              Controle financeiro pessoal
            </p>
            <h1 className="font-editorial text-[36px] sm:text-[42px] leading-[1.05] text-zinc-900 dark:text-zinc-100">
              {headingByMode[mode].title}
            </h1>
            <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
              {headingByMode[mode].subtitle}
            </p>
          </div>

          <div className="bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-7">
            {/* Underline Tab Switcher (Login / Register) */}
            {(mode === 'login' || mode === 'register') && (
              <div className="flex items-center gap-6 border-b border-zinc-200 dark:border-zinc-800 mb-6 -mt-1">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`pb-3 text-[13px] font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100'
                      : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`pb-3 text-[13px] font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100'
                      : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                  }`}
                >
                  Criar conta
                </button>
              </div>
            )}

            {/* Back Button on Forgot / Reset */}
            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 mb-5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar para o login</span>
              </button>
            )}

            {/* Notices */}
            {sessionExpiredNotice && !error && !successMsg && (
              <div className="mb-5 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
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
                className="mb-5 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mb-5 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span className="leading-relaxed">{successMsg}</span>
              </div>
            )}

            {/* LOGIN FORM */}
            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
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
                    placeholder="voce@exemplo.com"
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
                      className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-2 cursor-pointer"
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
                      className={`${inputClass} pr-10`}
                      placeholder="Digite sua senha"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-zinc-900 dark:accent-zinc-100 cursor-pointer"
                    />
                    <span className="text-xs text-zinc-600 dark:text-zinc-300">Manter conectado</span>
                  </label>
                  <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                    {rememberMe ? 'Até 7 dias' : '12 horas'}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 flex items-center justify-center gap-2 rounded-lg text-[13.5px] font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer mt-2"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Entrar'}
                </button>
              </form>
            )}

            {/* REGISTER FORM */}
            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="reg-name" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Nome
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClass}
                    placeholder="Como prefere ser chamado"
                    maxLength={100}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    E-mail
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    placeholder="voce@exemplo.com"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-password" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Senha
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-10`}
                      placeholder="Mín. 8 caracteres (letras e números)"
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-confirm" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Confirmar senha
                  </label>
                  <div className="relative">
                    <input
                      id="reg-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={`${inputClass} pr-10`}
                      placeholder="Repita sua senha"
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                      aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 accent-zinc-900 dark:accent-zinc-100 cursor-pointer shrink-0"
                  />
                  <span>
                    Li e concordo com os{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage?.('termos')}
                      className="font-semibold text-zinc-900 dark:text-zinc-100 underline underline-offset-2 cursor-pointer"
                    >
                      Termos de Uso
                    </button>{' '}
                    e a{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPublicPage?.('privacidade')}
                      className="font-semibold text-zinc-900 dark:text-zinc-100 underline underline-offset-2 cursor-pointer"
                    >
                      Política de Privacidade
                    </button>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 flex items-center justify-center gap-2 rounded-lg text-[13.5px] font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer mt-1"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar conta gratuita'}
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {mode === 'forgot' && (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="forgot-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    E-mail cadastrado
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    placeholder="voce@exemplo.com"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 flex items-center justify-center gap-2 rounded-lg text-[13.5px] font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enviar código por e-mail'}
                </button>
              </form>
            )}

            {/* RESET PASSWORD FORM */}
            {mode === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="reset-code" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Código de 6 dígitos
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className={`${inputClass} font-mono tracking-[0.35em] text-center`}
                    placeholder="000000"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reset-password" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Nova senha
                  </label>
                  <div className="relative">
                    <input
                      id="reset-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-10`}
                      placeholder="Mín. 8 caracteres (letras e números)"
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reset-confirm" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Confirmar nova senha
                  </label>
                  <input
                    id="reset-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClass}
                    placeholder="Repita a nova senha"
                    required
                    minLength={8}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 flex items-center justify-center gap-2 rounded-lg text-[13.5px] font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar nova senha'}
                </button>

                <button
                  type="button"
                  onClick={() => handleForgotPassword()}
                  disabled={isLoading}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer pt-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reenviar código</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="w-full border-t border-zinc-200/70 dark:border-zinc-800/70 py-4 px-5 sm:px-8">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 dark:text-zinc-500">
          <span>{APP_INFO.name} • v{APP_INFO.version}</span>
          <div className="flex sm:hidden items-center gap-4">
            <button type="button" onClick={() => onOpenPublicPage?.('sobre')} className="hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer">
              Sobre
            </button>
            <button type="button" onClick={() => onOpenPublicPage?.('privacidade')} className="hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer">
              Privacidade
            </button>
            <button type="button" onClick={() => onOpenPublicPage?.('cookies')} className="hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer">
              Cookies
            </button>
            <button type="button" onClick={() => onOpenPublicPage?.('termos')} className="hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer">
              Termos
            </button>
          </div>
          <span className="hidden sm:inline">Dados protegidos com criptografia em trânsito e isolamento por conta</span>
        </div>
      </footer>
    </div>
  );
}
