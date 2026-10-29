import { useState } from 'react';
import { Mail, Lock, ArrowRight, ArrowLeft, Loader2, WalletIcon, CheckCircle2, KeyRound, Eye, EyeOff, ShieldCheck, ExternalLink, RotateCcw, Clock, X } from 'lucide-react';
import { getSessionLogoutReason, clearSessionLogoutReason } from '../lib/session';

interface AuthProps {
  onLogin: (token: string, user: any, rememberMe?: boolean) => void;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export function Auth({ onLogin }: AuthProps) {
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
      return 'Sua sessão foi encerrada por inatividade para a segurança dos seus dados.';
    }
    if (reason === 'max_time') {
      return 'O tempo limite máximo da sua sessão ativa expirou. Faça login novamente.';
    }
    if (reason === 'server') {
      return 'Sua sessão expirou no servidor. Por favor, autentique-se novamente.';
    }
    return null;
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const clearMessages = () => {
    setError('');
    setSuccessMsg('');
    setSessionExpiredNotice(null);
    clearSessionLogoutReason();
    setIsTestMode(false);
  };

  // Enviar pedido de código de recuperação por e-mail noreply
  const handleForgotPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    clearMessages();

    if (!email) {
      setError('Por favor, informe seu e-mail cadastrado');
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
        throw new Error(data.error || 'Falha ao solicitar código de recuperação');
      }

      setSuccessMsg(data.message || 'Código enviado para o seu e-mail!');
      setPreviewUrl(data.previewUrl || null);
      setIsTestMode(Boolean(data.isTestAccount || data.previewUrl));
      setMode('reset');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Redefinir a senha com o código que chegou no e-mail
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!resetCode || resetCode.length !== 6) {
      setError('Informe o código de 6 dígitos recebido por e-mail');
      return;
    }

    if (password.length < 6) {
      setError('A nova senha deve ter no mínimo 6 caracteres');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas digitadas não coincidem');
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
        throw new Error(data.error || 'Falha ao redefinir senha');
      }

      setSuccessMsg('Senha alterada com sucesso! Conectando...');
      setTimeout(() => {
        if (data.token && data.user) {
          onLogin(data.token, data.user);
        } else {
          setMode('login');
          setPassword('');
          setConfirmPassword('');
          setResetCode('');
        }
      }, 1200);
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
        setError('A senha deve ter no mínimo 6 caracteres');
        return;
      }
      if (confirmPassword && password !== confirmPassword) {
        setError('As senhas não coincidem');
        return;
      }
    }

    setIsLoading(true);
    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Falha na autenticação');
      }

      clearSessionLogoutReason();
      onLogin(data.token, data.user, rememberMe);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#090d16] transition-colors relative antialiased">
      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-indigo-500/25">
            {mode === 'forgot' || mode === 'reset' ? (
              <ShieldCheck className="w-7 h-7 text-white" />
            ) : (
              <WalletIcon className="w-7 h-7 text-white" />
            )}
          </div>
          <h1 className="text-3xl font-black bg-linear-to-r from-slate-900 via-indigo-950 to-slate-800 dark:from-white dark:via-indigo-100 dark:to-zinc-300 bg-clip-text text-transparent tracking-tight mb-2 drop-shadow-xs">
            {mode === 'login' && 'Bem-vindo de volta'}
            {mode === 'register' && 'Crie sua conta'}
            {mode === 'forgot' && 'Recuperar Senha'}
            {mode === 'reset' && 'Nova Senha'}
          </h1>
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 max-w-xs">
            {mode === 'login' && 'Insira suas credenciais para acessar sua planilha financeira.'}
            {mode === 'register' && 'Comece a organizar suas finanças com tecnologia moderna.'}
            {mode === 'forgot' && 'Digite seu e-mail cadastrado para receber o código via noreply.'}
            {mode === 'reset' && 'Insira o código de 6 dígitos que enviamos para o seu e-mail.'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-2xl relative">
          {sessionExpiredNotice && !error && (
            <div className="mb-4 p-3.5 bg-amber-500/15 border border-amber-500/30 rounded-2xl text-amber-800 dark:text-amber-200 text-xs font-bold flex items-start justify-between gap-2.5 backdrop-blur-md">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 text-amber-500 mt-0.5" />
                <span>{sessionExpiredNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSessionExpiredNotice(null);
                  clearSessionLogoutReason();
                }}
                className="text-amber-600 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-200 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3.5 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-700 dark:text-rose-300 text-xs font-extrabold backdrop-blur-md">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-emerald-800 dark:text-emerald-300 text-xs font-extrabold flex items-center gap-2 backdrop-blur-md">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Banner de instrução sobre o código enviado por e-mail */}
          {mode === 'reset' && (
            <div className={`mb-5 p-4 rounded-2xl backdrop-blur-md flex items-start gap-3 border ${
              previewUrl || isTestMode
                ? 'bg-amber-500/10 border-amber-500/25'
                : 'bg-indigo-500/10 border-indigo-500/20'
            }`}>
              <Mail className={`w-5 h-5 shrink-0 mt-0.5 ${
                previewUrl || isTestMode ? 'text-amber-500' : 'text-indigo-500'
              }`} />
              <div className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                <span className={`font-extrabold block mb-1 ${
                  previewUrl || isTestMode ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-600 dark:text-indigo-400'
                }`}>
                  {previewUrl || isTestMode ? 'Ambiente de Teste (SMTP não configurado no .env):' : 'Código enviado por e-mail:'}
                </span>

                {previewUrl || isTestMode ? (
                  <div className="space-y-2">
                    <p className="text-[11.5px] text-amber-800 dark:text-amber-300 font-medium">
                      No modo gratuito do <strong>Resend</strong> (<code className="px-1 py-0.5 bg-black/10 dark:bg-white/10 rounded font-mono font-bold">onboarding@resend.dev</code>), envios diretos só são entregues para o e-mail proprietário da conta Resend até que um domínio próprio seja verificado.
                      <br />
                      Para este destinatário, geramos uma prévia instantânea com o seu código abaixo:
                    </p>
                    {previewUrl && (
                      <div className="pt-1">
                        <a
                          href={previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-[11px] font-bold transition-all shadow-sm cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Abrir e-mail simulado com o código
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <span>
                    Enviamos o código de 6 dígitos para <strong className="text-slate-900 dark:text-white">{email}</strong>. Verifique sua caixa de entrada e a pasta de <strong>spam/lixo eletrônico</strong>.
                  </span>
                )}
              </div>
            </div>
          )}

          {/* FORMULÁRIO 1: FORGOT PASSWORD (ETAPA 1) */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                  E-mail cadastrado
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs transition-all"
                    placeholder="seu@email.com"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center py-3.5 px-4 border-t border-white/40 rounded-2xl shadow-lg shadow-indigo-500/30 text-xs font-black uppercase tracking-wider text-white bg-linear-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed transition-all cursor-pointer mt-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    Enviar Código por E-mail
                    <ArrowRight className="ml-2 w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    clearMessages();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Voltar para o Login
                </button>
              </div>
            </form>
          )}

          {/* FORMULÁRIO 2: RESET PASSWORD (ETAPA 2) */}
          {mode === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                  Código de 6 dígitos recebido
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                    <KeyRound className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-2xl text-xs font-black tracking-widest text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs transition-all"
                    placeholder="Ex: 849201"
                    required
                    maxLength={6}
                    autoFocus
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                  Nova Senha
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-10 py-2.5 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs transition-all"
                    placeholder="Mínimo 6 caracteres"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                  Confirmar Nova Senha
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="block w-full pl-10 pr-10 py-2.5 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs transition-all"
                    placeholder="Repita a nova senha"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center py-3.5 px-4 border-t border-white/40 rounded-2xl shadow-lg shadow-indigo-500/30 text-xs font-black uppercase tracking-wider text-white bg-linear-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed transition-all cursor-pointer mt-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    Salvar Nova Senha
                    <ArrowRight className="ml-2 w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>

              <div className="pt-2 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleForgotPassword()}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Não recebeu o código? Reenviar e-mail
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    clearMessages();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer mt-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Voltar para o Login
                </button>
              </div>
            </form>
          )}

          {/* FORMULÁRIO 3: LOGIN / REGISTER */}
          {(mode === 'login' || mode === 'register') && (
            <form onSubmit={handleLoginRegister} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                  Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs transition-all disabled:opacity-70"
                    placeholder="seu@email.com"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                    Senha
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        clearMessages();
                      }}
                      className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer transition-colors"
                    >
                      Esqueceu a senha?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-10 py-2.5 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs transition-all"
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                    Confirmar Senha
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="block w-full pl-10 pr-10 py-2.5 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs transition-all"
                      placeholder="Repita sua senha"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded-md text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-white/20 dark:bg-black/40 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-600 dark:text-zinc-300">
                      Manter conectado
                    </span>
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold">
                    {rememberMe ? 'Sessão estendida' : 'Expira ao fechar'}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center py-3.5 px-4 border-t border-white/40 rounded-2xl shadow-lg shadow-indigo-500/30 text-xs font-black uppercase tracking-wider text-white bg-linear-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed transition-all cursor-pointer mt-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {mode === 'login' ? 'Entrar' : 'Criar Conta'}
                    <ArrowRight className="ml-2 w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* RODAPÉ: ALTERNAR ENTRE LOGIN E CADASTRO */}
          {(mode === 'login' || mode === 'register') && (
            <div className="mt-6 text-center flex flex-col gap-3">
              <button
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  clearMessages();
                  setPassword('');
                  setConfirmPassword('');
                }}
                className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline transition-all cursor-pointer"
              >
                {mode === 'login'
                  ? 'Não tem uma conta? Cadastre-se'
                  : 'Já tem uma conta? Entre'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
