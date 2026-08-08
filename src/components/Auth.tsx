import { useState } from 'react';
import { Mail, Lock, ArrowRight, Loader2, WalletIcon, CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';

interface AuthProps {
  onLogin: (token: string, user: any) => void;
}

export function Auth({ onLogin }: AuthProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsLoading(true);

    if (mode === 'forgot') {
      if (resetStep === 1) {
        // Step 1: Request 6-digit verification code
        try {
          const response = await fetch('/api/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
          });

          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'Falha ao solicitar código de verificação');
          }

          setSuccessMsg('Código de 6 dígitos gerado e preenchido! Digite sua nova senha para entrar.');
          if (data.code) {
            setDemoCode(data.code);
            setVerificationCode(data.code);
          }
          setResetStep(2);
        } catch (err: any) {
          setError(err.message);
        } finally {
          setIsLoading(false);
        }
        return;
      } else {
        // Step 2: Validate 6-digit code and set new password
        try {
          const response = await fetch('/api/auth/verify-reset-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, code: verificationCode, newPassword }),
          });

          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'Código inválido ou expirado');
          }

          if (data.token && data.user) {
            onLogin(data.token, data.user);
          } else {
            setSuccessMsg(data.message || 'Senha redefinida com sucesso! Faça login com a nova senha.');
            setMode('login');
            setResetStep(1);
            setPassword('');
            setNewPassword('');
          }
        } catch (err: any) {
          setError(err.message);
        } finally {
          setIsLoading(false);
        }
        return;
      }
    }

    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Falha na autenticação');
      }

      onLogin(data.token, data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50/80 dark:bg-zinc-950 transition-colors relative overflow-hidden antialiased">
      {/* Dynamic Ambient Background Glows */}
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-137.5 h-112.5 bg-indigo-500/10 dark:bg-indigo-600/15 rounded-full blur-[140px] -z-10 pointer-events-none" />
      <div className="fixed bottom-10 right-10 w-100 h-100 bg-violet-500/10 dark:bg-violet-600/10 rounded-full blur-[140px] -z-10 pointer-events-none" />

      <div className="w-full max-w-md">
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="w-16 h-16 bg-linear-to-tr from-indigo-600 via-indigo-500 to-violet-500 rounded-2xl flex items-center justify-center mb-4 shadow-xl shadow-indigo-500/25 ring-1 ring-white/20">
            {mode === 'forgot' ? <KeyRound className="w-8 h-8 text-white" /> : <WalletIcon className="w-8 h-8 text-white" />}
          </div>
          <h1 className="text-3xl font-extrabold bg-linear-to-r from-slate-900 via-slate-800 to-slate-700 dark:from-white dark:via-zinc-200 dark:to-zinc-400 bg-clip-text text-transparent tracking-tight mb-2">
            {mode === 'login' && 'Bem-vindo de volta'}
            {mode === 'register' && 'Crie sua conta'}
            {mode === 'forgot' && (resetStep === 1 ? 'Recuperar Senha' : 'Validar Código')}
          </h1>
          <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
            {mode === 'login' && 'Insira suas credenciais para acessar suas finanças.'}
            {mode === 'register' && 'Comece a gerenciar suas finanças agora mesmo.'}
            {mode === 'forgot' && (resetStep === 1 ? 'Digite seu e-mail para receber um código de validação.' : 'Insira o código de 6 dígitos e sua nova senha.')}
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-8 shadow-2xl relative border border-slate-200/80 dark:border-zinc-800">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/50 rounded-xl text-rose-600 dark:text-rose-400 text-xs font-bold">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/50 rounded-xl text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {successMsg}
              </div>
            )}

            {demoCode && mode === 'forgot' && resetStep === 2 && (
              <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/50 rounded-xl text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                <p className="font-bold">🔑 Código de Verificação:</p>
                <p className="text-lg font-mono font-extrabold text-indigo-600 dark:text-indigo-400 tracking-widest mt-1">
                  {demoCode}
                </p>
                <p className="text-[11px] text-indigo-500/80 dark:text-indigo-400/80 mt-1">
                  (Em produção, este código é enviado diretamente para a caixa de entrada do e-mail do usuário).
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  disabled={mode === 'forgot' && resetStep === 2}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3.5 py-2.5 border border-slate-200/80 dark:border-zinc-800 rounded-xl bg-slate-100/60 dark:bg-zinc-950/60 text-slate-900 dark:text-white text-xs font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all disabled:opacity-70"
                  placeholder="seu@email.com"
                  required
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Senha</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setResetStep(1); setError(''); setSuccessMsg(''); setDemoCode(''); }}
                      className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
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
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-3.5 py-2.5 border border-slate-200/80 dark:border-zinc-800 rounded-xl bg-slate-100/60 dark:bg-zinc-950/60 text-slate-900 dark:text-white text-xs font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                </div>
              </div>
            )}

            {mode === 'forgot' && resetStep === 2 && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Código de Verificação (6 dígitos)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      maxLength={6}
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      className="block w-full pl-10 pr-3.5 py-2.5 border border-slate-200/80 dark:border-zinc-800 rounded-xl bg-slate-100/60 dark:bg-zinc-950/60 text-slate-900 dark:text-white text-sm font-mono font-bold tracking-widest placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                      placeholder="123456"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Nova Senha</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="block w-full pl-10 pr-3.5 py-2.5 border border-slate-200/80 dark:border-zinc-800 rounded-xl bg-slate-100/60 dark:bg-zinc-950/60 text-slate-900 dark:text-white text-xs font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                      placeholder="Nova senha (mínimo 6 caracteres)"
                      required
                      minLength={6}
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center py-3 px-4 border border-transparent rounded-xl shadow-md shadow-indigo-500/20 text-xs font-extrabold uppercase tracking-wider text-white bg-linear-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {mode === 'login' && 'Entrar'}
                  {mode === 'register' && 'Criar Conta'}
                  {mode === 'forgot' && (resetStep === 1 ? 'Enviar Código de Verificação' : 'Validar Código e Redefinir Senha')}
                  <ArrowRight className="ml-2 w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center flex flex-col gap-3">
            {mode !== 'forgot' ? (
              <button
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                  setSuccessMsg('');
                }}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline transition-all cursor-pointer"
              >
                {mode === 'login' 
                  ? 'Não tem uma conta? Cadastre-se' 
                  : 'Já tem uma conta? Entre'}
              </button>
            ) : (
              <button
                onClick={() => {
                  setMode('login');
                  setResetStep(1);
                  setError('');
                  setSuccessMsg('');
                  setDemoCode('');
                }}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline transition-all cursor-pointer"
              >
                Voltar para o Login
              </button>
            )}

            <div className="pt-4 border-t border-slate-200/80 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => onLogin('local-offline-mode', { email: 'usuario-local@offline.com' })}
                className="text-xs font-semibold text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Acessar modo offline (Sem banco de dados)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
