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
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50/80 dark:bg-[#05070d] transition-colors relative overflow-hidden antialiased">
      {/* Ambient Liquid Gradient Blobs Canvas */}
      <div className="liquid-canvas">
        <div className="liquid-orb animate-liquid-blob-1 top-[-10%] left-[-10%] w-[600px] h-[600px] bg-indigo-500/25 dark:bg-indigo-600/30" />
        <div className="liquid-orb animate-liquid-blob-2 bottom-[-10%] right-[-10%] w-[550px] h-[550px] bg-violet-500/20 dark:bg-purple-600/30" />
        <div className="liquid-orb animate-liquid-blob-3 top-[40%] right-[30%] w-[450px] h-[450px] bg-cyan-500/20 dark:bg-cyan-500/20" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="w-16 h-16 bg-linear-to-br from-indigo-500 via-indigo-600 to-violet-600 rounded-3xl flex items-center justify-center mb-4 shadow-xl shadow-indigo-500/30 border-t border-white/40 ring-1 ring-white/20">
            {mode === 'forgot' ? <KeyRound className="w-8 h-8 text-white" /> : <WalletIcon className="w-8 h-8 text-white" />}
          </div>
          <h1 className="text-3xl font-black bg-linear-to-r from-slate-900 via-indigo-950 to-slate-800 dark:from-white dark:via-indigo-100 dark:to-zinc-300 bg-clip-text text-transparent tracking-tight mb-2 drop-shadow-xs">
            {mode === 'login' && 'Bem-vindo de volta'}
            {mode === 'register' && 'Crie sua conta'}
            {mode === 'forgot' && (resetStep === 1 ? 'Recuperar Senha' : 'Validar Código')}
          </h1>
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 max-w-xs">
            {mode === 'login' && 'Insira suas credenciais para acessar suas finanças em Liquid Glass.'}
            {mode === 'register' && 'Comece a gerenciar suas finanças agora mesmo.'}
            {mode === 'forgot' && (resetStep === 1 ? 'Digite seu e-mail para receber um código de validação.' : 'Insira o código de 6 dígitos e sua nova senha.')}
          </p>
        </div>

        <div className="glass-card rounded-3xl p-8 shadow-2xl relative border-t border-white/80 dark:border-white/20 backdrop-blur-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3.5 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-700 dark:text-rose-300 text-xs font-extrabold backdrop-blur-md">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-emerald-800 dark:text-emerald-300 text-xs font-extrabold flex items-center gap-2 backdrop-blur-md">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                {successMsg}
              </div>
            )}

            {demoCode && mode === 'forgot' && resetStep === 2 && (
              <div className="p-4 glass-button rounded-2xl text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                <p className="font-extrabold uppercase tracking-wider text-[10px] text-slate-500 dark:text-zinc-400">🔑 Código de Verificação:</p>
                <p className="text-xl font-mono font-black text-indigo-600 dark:text-indigo-400 tracking-widest mt-1">
                  {demoCode}
                </p>
                <p className="text-[11px] text-indigo-500/80 dark:text-indigo-400/80 mt-1">
                  (Em produção, este código é enviado diretamente para a caixa de entrada do e-mail do usuário).
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  disabled={mode === 'forgot' && resetStep === 2}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3.5 py-2.5 glass-input rounded-2xl text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none disabled:opacity-70"
                  placeholder="seu@email.com"
                  required
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">Senha</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setResetStep(1); setError(''); setSuccessMsg(''); setDemoCode(''); }}
                      className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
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
                    className="block w-full pl-10 pr-3.5 py-2.5 glass-input rounded-2xl text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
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
                  <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">Código de Verificação (6 dígitos)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      maxLength={6}
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      className="block w-full pl-10 pr-3.5 py-2.5 glass-input rounded-2xl text-sm font-mono font-black tracking-widest placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none"
                      placeholder="123456"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">Nova Senha</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="block w-full pl-10 pr-3.5 py-2.5 glass-input rounded-2xl text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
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
              className="w-full flex items-center justify-center py-3.5 px-4 border-t border-white/40 rounded-2xl shadow-lg shadow-indigo-500/30 text-xs font-black uppercase tracking-wider text-white bg-linear-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed transition-all cursor-pointer mt-2"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {mode === 'login' && 'Entrar'}
                  {mode === 'register' && 'Criar Conta'}
                  {mode === 'forgot' && (resetStep === 1 ? 'Enviar Código de Verificação' : 'Validar Código e Redefinir Senha')}
                  <ArrowRight className="ml-2 w-4 h-4 stroke-[2.5]" />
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
                className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline transition-all cursor-pointer"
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
                className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline transition-all cursor-pointer"
              >
                Voltar para o Login
              </button>
            )}

            <div className="pt-4 border-t border-slate-200/50 dark:border-white/10">
              <button
                type="button"
                onClick={() => onLogin('local-offline-mode', { email: 'usuario-local@offline.com' })}
                className="text-xs font-bold text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 transition-colors cursor-pointer"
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
