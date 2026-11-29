import React, { useMemo } from 'react';
import { AppPreferences } from '../../../lib/settings';
import { SessionInfo, formatDuration, formatTimeAgo } from '../../../lib/session';
import { ShieldCheck, Activity, LogOut, Clock, Timer } from 'lucide-react';

import type { UserProfile } from '../../../types';

interface SegurancaTabProps {
  sessionInfo: SessionInfo;
  currentUser: UserProfile | null;
  preferences: AppPreferences;
  updatePreferences: (prefs: Partial<AppPreferences>) => void;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
  onTerminateSession: () => void;
}

export const SegurancaTab: React.FC<SegurancaTabProps> = ({
  sessionInfo,
  currentUser,
  preferences,
  updatePreferences,
  setHasUnsavedChanges,
  onTerminateSession,
}) => {
  const remainingInactivityMs = useMemo(() => {
    if (!sessionInfo.lastActivity || !preferences.sessionTimeoutMinutes) return null;
    const timeoutMs = preferences.sessionTimeoutMinutes * 60 * 1000;
    const elapsed = Date.now() - sessionInfo.lastActivity;
    return Math.max(0, timeoutMs - elapsed);
  }, [sessionInfo.lastActivity, sessionInfo.elapsedMs, preferences.sessionTimeoutMinutes]);

  return (
    <div className="space-y-6 animate-in fade-in">
      
      {/* Header da Seção */}
      <div className="flex items-center justify-between pb-2 border-b border-zinc-200/60 dark:border-[#242730]">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            Sessão & Segurança de Acesso
          </h2>
          <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
            Monitore a conexão ativa e configure regras automáticas de inatividade para proteção dos seus dados.
          </p>
        </div>
      </div>

      {/* Telemetria da Sessão Ativa */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Activity className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Status da Sessão em Tempo Real
              </h3>
              <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                Identificador: <span className="font-mono text-indigo-600 dark:text-indigo-400">{currentUser?.email || 'Usuário Autenticado'}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onTerminateSession}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-700 dark:text-rose-300 hover:text-white text-xs font-semibold transition-all cursor-pointer border border-rose-500/30"
          >
            <LogOut className="w-3.5 h-3.5" />
            Encerrar Sessão Agora
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-zinc-50 dark:bg-[#181b21] p-3.5 rounded-2xl border border-zinc-200 dark:border-[#242730]">
            <div className="text-[10px] font-semibold uppercase text-zinc-400 dark:text-zinc-500">Tempo Conectado</div>
            <div className="text-sm font-semibold text-zinc-900 dark:text-white font-mono mt-0.5">
              {formatDuration(sessionInfo.elapsedMs)}
            </div>
          </div>
          <div className="bg-zinc-50 dark:bg-[#181b21] p-3.5 rounded-2xl border border-zinc-200 dark:border-[#242730]">
            <div className="text-[10px] font-semibold uppercase text-zinc-400 dark:text-zinc-500">Última Interação</div>
            <div className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
              {formatTimeAgo(sessionInfo.lastActivity)}
            </div>
          </div>
          <div className="bg-zinc-50 dark:bg-[#181b21] p-3.5 rounded-2xl border border-zinc-200 dark:border-[#242730]">
            <div className="text-[10px] font-semibold uppercase text-zinc-400 dark:text-zinc-500">Até Inatividade</div>
            <div className="text-sm font-semibold text-amber-600 dark:text-amber-400 font-mono mt-0.5">
              {remainingInactivityMs !== null ? formatDuration(remainingInactivityMs) : 'Desativado'}
            </div>
          </div>
          <div className="bg-zinc-50 dark:bg-[#181b21] p-3.5 rounded-2xl border border-zinc-200 dark:border-[#242730]">
            <div className="text-[10px] font-semibold uppercase text-zinc-400 dark:text-zinc-500">Duração Máxima</div>
            <div className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 font-mono mt-0.5">
              {preferences.maxSessionHours}h
            </div>
          </div>
        </div>
      </div>

      {/* Regra de Timeout por Inatividade */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
            <Clock className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Tempo Limite por Inatividade
            </h3>
            <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
              Encerra a sessão automaticamente caso nenhuma interação seja detectada pelo mouse ou teclado
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { value: 15, label: '15 Minutos', tag: 'Alta Segurança' },
            { value: 30, label: '30 Minutos', tag: 'Recomendado' },
            { value: 60, label: '1 Hora', tag: 'Padrão' },
            { value: 120, label: '2 Horas', tag: 'Estendido' },
            { value: 240, label: '4 Horas', tag: 'Trabalho Longo' },
            { value: 0, label: 'Desativado', tag: 'Sem Limite' },
          ].map(opt => {
            const isSelected = preferences.sessionTimeoutMinutes === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  updatePreferences({ sessionTimeoutMinutes: opt.value });
                  setHasUnsavedChanges(true);
                }}
                className={`p-3 rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-lg ring-1 ring-white/20'
                    : 'bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#262a35]'
                }`}
              >
                <span className="text-xs font-semibold">{opt.label}</span>
                <span className={`text-[10px] font-bold mt-1 px-1.5 py-0.5 rounded-md ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-zinc-200/50 dark:bg-white/10 text-zinc-500 dark:text-zinc-400'
                }`}>
                  {opt.tag}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Aviso Prévio e Duração Máxima */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Aviso Prévio */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Timer className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Aviso Prévio de Expiração
              </h3>
              <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                Contagem regressiva no alerta antes do logout
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 30, label: '30 Segundos' },
              { value: 60, label: '1 Minuto' },
              { value: 120, label: '2 Minutos' },
            ].map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  updatePreferences({ sessionWarningSeconds: opt.value });
                  setHasUnsavedChanges(true);
                }}
                className={`py-2.5 px-2 text-xs font-semibold rounded-xl transition-all cursor-pointer border text-center ${
                  preferences.sessionWarningSeconds === opt.value
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-zinc-50 dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#262a35]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Duração Máxima */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
            <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Duração Máxima da Sessão
              </h3>
              <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                Tempo contínuo antes de exigir novo login
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { value: 12, label: '12 Horas' },
              { value: 24, label: '24 Horas' },
              { value: 168, label: '7 Dias' },
              { value: 720, label: '30 Dias' },
            ].map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  updatePreferences({ maxSessionHours: opt.value });
                  setHasUnsavedChanges(true);
                }}
                className={`py-2.5 px-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer border text-center ${
                  preferences.maxSessionHours === opt.value
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-zinc-50 dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#262a35]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};
