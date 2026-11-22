import React, { useState, useMemo } from 'react';
import {
  Mail,
  Lock,
  ArrowRight,
  ArrowLeft,
  Loader2,
  WalletIcon,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  ExternalLink,
  RotateCcw,
  Clock,
  X,
  Sun,
  Moon,
  AlertCircle,
  LockKeyhole,
  CloudCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { getSessionLogoutReason, clearSessionLogoutReason } from '../lib/session';

interface AuthProps {
  onLogin: (token: string, user: any, rememberMe?: boolean) => void;
  isDark?: boolean;
  onToggleDark?: () => void;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

function getPasswordStrength(pwd: string): { score: number; label: string; colorClass: string } {
  if (!pwd) return { score: 0, label: '', colorClass: '' };
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++;

  if (score <= 1) return { score: 1, label: 'Fraca', colorClass: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Razoável', colorClass: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Boa', colorClass: 'bg-emerald-500' };
  return { score: 4, label: 'Forte', colorClass: 'bg-emerald-600' };
}

export function Auth({ onLogin, isDark, onToggleDark }: AuthProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isTestMode, setIsTestMode] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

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

  const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);

  const clearMessages = () => {
    setError('');
    setSuccessMsg('');
    setSessionExpiredNotice(null);
    clearSessionLogoutReason();
    setIsTestMode(false);
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    clearMessages();
    if (nextMode === 'login' || nextMode === 'register') {
      setPassword('');
      setConfirmPassword('');
    }
  };

  // Enviar pedido de código de recuperação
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Falha ao solicitar código de recuperação.');
      }

      setSuccessMsg(data.message || 'Código enviado para o seu e-mail.');
      setPreviewUrl(data.previewUrl || null);
      setIsTestMode(Boolean(data.isTestAccount || data.previewUrl));
      setMode('reset');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Redefinir senha com código OTP
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!resetCode || resetCode.length !== 6) {
      setError('Informe o código de 6 dígitos recebido por e-mail.');
      return;
    }

    if (password.length < 6) {
      setError('A nova senha deve ter no mínimo 6 caracteres.');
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Falha ao redefinir senha.');
      }

      setSuccessMsg('Senha redefinida com sucesso. Conectando...');
      setTimeout(() => {
        if (data.token && data.user) {
          onLogin(data.token, data.user);
        } else {
          setMode('login');
          setPassword('');
          setConfirmPassword('');
          setResetCode('');
        }
      }, 1000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Login ou Registro
  const handleLoginRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (mode === 'register') {
      if (password.length < 6) {
        setError('A senha deve ter no mínimo 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas não coincidem.');
        return;
      }
    }

    setIsLoading(true);
    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Falha na autenticação.');
      }

      clearSessionLogoutReason();
      onLogin(data.token, data.user, rememberMe);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const inputBaseClass =
    'block w-full h-11 pl-10 pr-3.5 bg-white dark:bg-[#13151a] border border-zinc-300 dark:border-[#2a2d37] rounded-xl text-[13px] font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-indigo-600 dark:focus:border-indigo-500 focus:ring-2 focus:ring-indigo-600/15 transition-colors';

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#0b0c0f] text-zinc-900 dark:text-zinc-100 antialiased">
      {/* LEFT PANEL — Editorial Product Showcase (Desktop) */}
      <aside
        className="hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col justify-between p-10 xl:p-14 bg-[#0f1116] text-zinc-100 border-r border-zinc-800/80 relative overflow-hidden"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      >
        {/* Top Brand */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-900 flex items-center justify-center shrink-0">
            <WalletIcon className="w-4 h-4 stroke-[2.2]" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-white">Finanças</span>
        </div>

        {/* Center Editorial Copy + Realistic Product Snapshot */}
        <div className="relative z-10 my-auto py-10 space-y-8 max-w-md">
          <div className="space-y-3">
            <h2 className="text-3xl xl:text-[34px] font-semibold tracking-tight text-white leading-[1.15]">
              Clareza sobre cada real que entra e sai.
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Organize faturas mensais, simule compras parceladas antes de decidir e acompanhe suas tabelas de economia em um só lugar.
            </p>
          </div>

          {/* Crisp Product Preview Card */}
          <div className="rounded-2xl bg-[#151820] border border-zinc-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/90 pb-3">
              <div>
                <p className="text-[11px] font-medium text-zinc-400">Resumo mensal</p>
                <p className="text-xl font-semibold text-white font-mono-numbers tracking-tight mt-0.5">
                  R$ 2.840,00
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[11px] font-medium font-mono-numbers">
                +36,4% livre
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#1b1f29] border border-zinc-800/80 p-3">
                <span className="text-[11px] text-zinc-400 block">Receitas</span>
                <span className="text-sm font-semibold text-emerald-400 font-mono-numbers mt-0.5 block">
                  R$ 7.800,00
                </span>
              </div>
              <div className="rounded-xl bg-[#1b1f29] border border-zinc-800/80 p-3">
                <span className="text-[11px] text-zinc-400 block">Faturas</span>
                <span className="text-sm font-semibold text-zinc-100 font-mono-numbers mt-0.5 block">
                  R$ 4.960,00
                </span>
              </div>
            </div>

            {/* Miniature Savings Goal Strip */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400 font-medium">Reserva de emergência</span>
                <span className="text-zinc-200 font-medium font-mono-numbers">68%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div className="h-full w-[68%] bg-emerald-500 rounded-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Factual Trust Highlights */}
        <div className="relative z-10 space-y-2.5 pt-6 border-t border-zinc-800/80 text-xs text-zinc-400">
          <div className="flex items-center gap-2.5">
            <LockKeyhole className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>Senhas criptografadas e autenticação segura via JWT</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CloudCheck className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>Sincronização automática com banco de dados na nuvem</span>
          </div>
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>Categorias, contas, orçamentos e modo privacidade</span>
          </div>
        </div>
      </aside>

      {/* RIGHT PANEL — Clean Focused Authentication Form */}
      <main className="lg:col-span-7 xl:col-span-7 flex flex-col justify-between min-h-screen px-5 sm:px-10 py-6 sm:py-8">
        {/* Top Utility Row */}
        <div className="flex items-center justify-between">
          {/* Mobile Brand */}
          <div className="flex lg:hidden items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center">
              <WalletIcon className="w-4 h-4 stroke-[2.2]" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Finanças
            </span>
          </div>

          <div className="hidden lg:block" />

          {/* Theme Toggle */}
          {onToggleDark && (
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
              title={isDark ? 'Tema claro' : 'Tema escuro'}
              className="w-9 h-9 rounded-lg flex items-center justify-center bg-white dark:bg-[#161920] border border-zinc-200 dark:border-[#2a2d37] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#1e222b] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Center Auth Form Container */}
        <div className="w-full max-w-[390px] mx-auto my-auto py-8">
          {/* Mode Segmented Control (Login / Register) */}
          {(mode === 'login' || mode === 'register') && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-zinc-100 dark:bg-[#151820] border border-zinc-200/80 dark:border-[#242730] mb-7">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#232732] text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#232732] text-zinc-900 dark:text-white shadow-2xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                Criar conta
              </button>
            </div>
          )}

          {/* Heading */}
          <div className="mb-6">
            {(mode === 'forgot' || mode === 'reset') && (
              <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-[#181b21] border border-zinc-200 dark:border-[#272a34] flex items-center justify-center text-zinc-700 dark:text-zinc-200 mb-4">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
            )}
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {mode === 'login' && 'Bem-vindo de volta'}
              {mode === 'register' && 'Crie sua conta'}
              {mode === 'forgot' && 'Recuperar acesso'}
              {mode === 'reset' && 'Definir nova senha'}
            </h1>
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-1">
              {mode === 'login' && 'Insira seu e-mail e senha para acessar sua planilha.'}
              {mode === 'register' && 'Preencha seus dados para começar a organizar suas finanças.'}
              {mode === 'forgot' && 'Enviaremos um código de 6 dígitos para o seu e-mail cadastrado.'}
              {mode === 'reset' && 'Informe o código recebido e escolha sua nova senha.'}
            </p>
          </div>

          {/* Alerts */}
          {sessionExpiredNotice && !error && (
            <div className="mb-5 p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl text-amber-800 dark:text-amber-200 text-xs flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <span className="leading-relaxed">{sessionExpiredNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSessionExpiredNotice(null);
                  clearSessionLogoutReason();
                }}
                className="text-amber-600 hover:text-amber-800 dark:text-amber-400 p-0.5 cursor-pointer"
                aria-label="Fechar aviso"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-3.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              <span className="leading-relaxed">{successMsg}</span>
            </div>
          )}

          {/* Reset Code Delivery Notice */}
          {mode === 'reset' && (
            <div
              className={`mb-5 p-3.5 rounded-xl border text-xs leading-relaxed ${
                previewUrl || isTestMode
                  ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200'
                  : 'bg-zinc-50 dark:bg-[#151820] border-zinc-200 dark:border-[#272a34] text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {previewUrl || isTestMode ? (
                <div className="space-y-2">
                  <p className="font-semibold">Ambiente de teste de e-mail</p>
                  <p className="text-[11px] opacity-90">
                    Geramos uma visualização simulada com o seu código de verificação abaixo:
                  </p>
                  {previewUrl && (
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-medium transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Abrir e-mail com código
                    </a>
                  )}
                </div>
              ) : (
                <p>
                  Código enviado para <strong className="text-zinc-900 dark:text-zinc-100">{email}</strong>. Verifique também sua caixa de spam.
                </p>
              )}
            </div>
          )}

          {/* FORM 1: FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  E-mail cadastrado
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputBaseClass}
                    placeholder="nome@exemplo.com"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 flex items-center justify-center gap-2 rounded-xl text-[13px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Enviar código</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Voltar para o login
                </button>
              </div>
            </form>
          )}

          {/* FORM 2: RESET PASSWORD */}
          {mode === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Código de verificação
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <KeyRound className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="block w-full h-11 pl-10 pr-3.5 bg-white dark:bg-[#13151a] border border-zinc-300 dark:border-[#2a2d37] rounded-xl text-sm font-semibold font-mono tracking-[0.3em] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 placeholder:tracking-normal focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 transition-colors"
                    placeholder="000000"
                    required
                    maxLength={6}
                    autoFocus
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Nova senha
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputBaseClass} pr-10`}
                    placeholder="Mínimo 6 caracteres"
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

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Confirmar nova senha
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`${inputBaseClass} pr-10`}
                    placeholder="Repita a nova senha"
                    required
                    minLength={6}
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
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 flex items-center justify-center gap-2 rounded-xl text-[13px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Salvar nova senha</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-2 flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleForgotPassword()}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reenviar código por e-mail
                </button>

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Voltar para o login
                </button>
              </div>
            </form>
          )}

          {/* FORM 3: LOGIN / REGISTER */}
          {(mode === 'login' || mode === 'register') && (
            <form onSubmit={handleLoginRegister} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  E-mail
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputBaseClass}
                    placeholder="nome@exemplo.com"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Senha
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Esqueceu a senha?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputBaseClass} pr-10`}
                    placeholder={mode === 'login' ? 'Digite sua senha' : 'Mínimo 6 caracteres'}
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

                {/* Subtle Password Strength Bar on Register */}
                {mode === 'register' && password.length > 0 && (
                  <div className="pt-1 space-y-1">
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 rounded-full transition-colors ${
                            passwordStrength.score >= level
                              ? passwordStrength.colorClass
                              : 'bg-zinc-200 dark:bg-[#242730]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Força da senha: <span className="font-medium text-zinc-700 dark:text-zinc-200">{passwordStrength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Confirmar senha
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={`${inputBaseClass} pr-10`}
                      placeholder="Repita sua senha"
                      required
                      minLength={6}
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
                </div>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                      Manter conectado
                    </span>
                  </label>
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                    {rememberMe ? '30 dias' : '12 horas'}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 flex items-center justify-center gap-2 rounded-xl text-[13px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer mt-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Entrar' : 'Criar conta'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Bottom Subtle Footer */}
        <div className="flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500">
          <span>Finanças • Controle financeiro pessoal</span>
          <span className="hidden sm:inline">Conexão protegida</span>
        </div>
      </main>
    </div>
  );
}
