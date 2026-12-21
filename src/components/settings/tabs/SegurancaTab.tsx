import React, { useMemo, useState } from 'react';
import { AppPreferences } from '../../../lib/settings';
import {
  SessionInfo,
  changeUserPassword,
  formatDuration,
  formatTimeAgo,
  logoutAllUserSessions,
} from '../../../lib/session';
import {
  ShieldCheck,
  Activity,
  LogOut,
  Clock,
  Timer,
  KeyRound,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react';

import type { UserProfile } from '../../../types';
import { savePasswordCredential } from '../../../lib/passwordManager';

interface SegurancaTabProps {
  sessionInfo: SessionInfo;
  currentUser: UserProfile | null;
  preferences: AppPreferences;
  updatePreferences: (prefs: Partial<AppPreferences>) => void;
  onTerminateSession: () => void;
  onForceLogoutAll?: () => void;
}

export const SegurancaTab: React.FC<SegurancaTabProps> = ({
  sessionInfo,
  currentUser,
  preferences,
  updatePreferences,
  onTerminateSession,
  onForceLogoutAll,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (!currentPassword) {
      setPasswordStatus({ text: 'Informe sua senha atual.', type: 'error' });
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordStatus({
        text: 'A nova senha deve ter no mínimo 8 caracteres, incluindo letras e números.',
        type: 'error',
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordStatus({ text: 'A confirmação da nova senha não coincide.', type: 'error' });
      return;
    }

    setIsChangingPassword(true);
    const result = await changeUserPassword(currentPassword, newPassword);
    setIsChangingPassword(false);

    if (result.success) {
      if (currentUser?.email) {
        void savePasswordCredential(currentUser.email, newPassword, currentUser.name);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordStatus({
        text: result.message || 'Senha atualizada! Outros dispositivos foram desconectados.',
        type: 'success',
      });
    } else {
      setPasswordStatus({
        text: result.error || 'Não foi possível alterar sua senha.',
        type: 'error',
      });
    }
  };

  const handleLogoutAllDevices = async () => {
    setIsRevokingAll(true);
    const result = await logoutAllUserSessions();
    setIsRevokingAll(false);
    setConfirmRevokeAll(false);
    if (result.success) {
      if (onForceLogoutAll) {
        onForceLogoutAll();
      } else {
        onTerminateSession();
      }
    } else {
      setPasswordStatus({ text: result.error || 'Falha ao encerrar sessões.', type: 'error' });
    }
  };
  const remainingInactivityMs = useMemo(() => {
    if (!sessionInfo.lastActivity || !preferences.sessionTimeoutMinutes) return null;
    const timeoutMs = preferences.sessionTimeoutMinutes * 60 * 1000;
    const elapsed = Date.now() - sessionInfo.lastActivity;
    return Math.max(0, timeoutMs - elapsed);
  }, [sessionInfo.lastActivity, sessionInfo.elapsedMs, preferences.sessionTimeoutMinutes]);

  return (
    <div className="space-y-6">
      
      {/* Header da Seção */}
      <div className="flex items-center gap-3 pb-4 border-b border-(--border-hairline)">
        <span className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </span>
        <div>
          <h2 className="text-base sm:text-xl font-semibold text-zinc-900 dark:text-zinc-100 leading-tight">
            Sessão & Segurança de Acesso
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Monitore a conexão ativa, gerencie dispositivos conectados e configure o tempo limite de inatividade.
          </p>
        </div>
      </div>

      {/* Telemetria da Sessão Ativa */}
      <div className="velora-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-(--border-hairline)">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/12 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Activity className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Status da Sessão em Tempo Real
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Conta: <span className="font-mono text-zinc-700 dark:text-zinc-200">{currentUser?.email || 'Usuário Autenticado'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {confirmRevokeAll ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isRevokingAll}
                  onClick={handleLogoutAllDevices}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isRevokingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Smartphone className="w-3.5 h-3.5" />}
                  Confirmar revogação global
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRevokeAll(false)}
                  className="px-2.5 py-1.5 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300 text-xs font-medium cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRevokeAll(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-(--surface-subtle) hover:bg-(--surface-elevated) text-zinc-700 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer border border-(--border-hairline)"
              >
                <Smartphone className="w-3.5 h-3.5 text-amber-500" />
                Desconectar todos
              </button>
            )}

            <button
              type="button"
              onClick={onTerminateSession}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-600 text-rose-600 dark:text-rose-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer border border-rose-500/25"
            >
              <LogOut className="w-3.5 h-3.5" />
              Encerrar sessão
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-(--surface-subtle) p-3.5 rounded-2xl border border-(--border-hairline)">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Tempo Conectado</div>
            <div className="text-sm font-semibold text-zinc-900 dark:text-white font-mono-numbers mt-1">
              {formatDuration(sessionInfo.elapsedMs)}
            </div>
          </div>
          <div className="bg-(--surface-subtle) p-3.5 rounded-2xl border border-(--border-hairline)">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Última Interação</div>
            <div className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-1">
              {formatTimeAgo(sessionInfo.lastActivity)}
            </div>
          </div>
          <div className="bg-(--surface-subtle) p-3.5 rounded-2xl border border-(--border-hairline)">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Até Inatividade</div>
            <div className="text-sm font-semibold text-amber-600 dark:text-amber-400 font-mono-numbers mt-1">
              {remainingInactivityMs !== null ? formatDuration(remainingInactivityMs) : 'Desativado'}
            </div>
          </div>
          <div className="bg-(--surface-subtle) p-3.5 rounded-2xl border border-(--border-hairline)">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Duração Máxima</div>
            <div className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 font-mono-numbers mt-1">
              {preferences.maxSessionHours}h
            </div>
          </div>
        </div>
      </div>

      {/* Regra de Timeout por Inatividade */}
      <div className="velora-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3 pb-3.5 border-b border-(--border-hairline)">
          <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <Clock className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Tempo Limite por Inatividade
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Encerra a sessão automaticamente caso nenhuma interação seja detectada.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { value: 15, label: '15 Minutos', tag: 'Alta Segurança' },
            { value: 30, label: '30 Minutos', tag: 'Recomendado' },
            { value: 60, label: '1 Hora', tag: 'Padrão' },
            { value: 120, label: '2 Horas', tag: 'Estendido' },
            { value: 240, label: '4 Horas', tag: 'Longo' },
            { value: 0, label: 'Desativado', tag: 'Sem Limite' },
          ].map((opt) => {
            const isSelected = preferences.sessionTimeoutMinutes === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  updatePreferences({ sessionTimeoutMinutes: opt.value });
                }}
                className={`p-3 rounded-2xl flex flex-col items-center justify-center text-center transition-colors cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-(--surface-subtle) border-(--border-hairline) text-zinc-700 dark:text-zinc-300 hover:border-(--border-strong)'
                }`}
              >
                <span className="text-xs font-semibold">{opt.label}</span>
                <span
                  className={`text-[10px] font-medium mt-1 px-1.5 py-0.5 rounded-md ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-(--surface-card) text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {opt.tag}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Aviso Prévio e Duração Máxima */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Aviso Prévio */}
        <div className="velora-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3.5 border-b border-(--border-hairline)">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/12 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Timer className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Aviso Prévio de Expiração
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Contagem regressiva antes do logout automático.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 30, label: '30 Segundos' },
              { value: 60, label: '1 Minuto' },
              { value: 120, label: '2 Minutos' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  updatePreferences({ sessionWarningSeconds: opt.value });
                }}
                className={`py-2.5 px-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer border text-center ${
                  preferences.sessionWarningSeconds === opt.value
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-(--surface-subtle) border-(--border-hairline) text-zinc-700 dark:text-zinc-300 hover:border-(--border-strong)'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Duração Máxima */}
        <div className="velora-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3.5 border-b border-(--border-hairline)">
            <div className="w-9 h-9 rounded-2xl bg-cyan-500/12 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Activity className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Duração Máxima da Sessão
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Tempo contínuo antes de exigir novo login.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { value: 12, label: '12 Horas' },
              { value: 24, label: '24 Horas' },
              { value: 168, label: '7 Dias' },
              { value: 720, label: '30 Dias' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  updatePreferences({ maxSessionHours: opt.value });
                }}
                className={`py-2.5 px-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer border text-center ${
                  preferences.maxSessionHours === opt.value
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-(--surface-subtle) border-(--border-hairline) text-zinc-700 dark:text-zinc-300 hover:border-(--border-strong)'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Alteração de Senha Autenticada */}
      <form
        onSubmit={handleChangePassword}
        className="velora-card p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-(--border-hairline)">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <KeyRound className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Alterar Senha de Acesso
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Mínimo de 8 caracteres com letras e números. Outras sessões ativas são revogadas automaticamente.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-zinc-600 dark:text-zinc-300 bg-(--surface-subtle) border border-(--border-hairline) hover:border-(--border-strong) cursor-pointer shrink-0"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPasswords ? 'Ocultar' : 'Mostrar'}</span>
          </button>
        </div>

        {passwordStatus && (
          <div
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
              passwordStatus.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
            }`}
          >
            {passwordStatus.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{passwordStatus.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Senha atual
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Digite sua senha atual"
              className="w-full h-10 px-3 rounded-xl text-xs bg-(--surface-subtle) border border-(--border-hairline) text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Nova senha (8+ caracteres)
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Ex: Financa2026"
              minLength={8}
              className="w-full h-10 px-3 rounded-xl text-xs bg-(--surface-subtle) border border-(--border-hairline) text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Confirmar nova senha
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Repita a nova senha"
              minLength={8}
              className="w-full h-10 px-3 rounded-xl text-xs bg-(--surface-subtle) border border-(--border-hairline) text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isChangingPassword}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
          >
            {isChangingPassword ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <KeyRound className="w-3.5 h-3.5" />
            )}
            <span>Atualizar Senha</span>
          </button>
        </div>
      </form>
    </div>
  );
};
