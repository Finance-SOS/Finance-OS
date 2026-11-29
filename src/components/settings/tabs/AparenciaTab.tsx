import React from 'react';
import { motion } from 'motion/react';
import { AppPreferences, triggerThemeTransition } from '../../../lib/settings';
import { getCurrencySymbol } from '../../../lib/utils';
import { Palette, Sparkles, Globe, Eye, EyeOff, Bell, Check } from 'lucide-react';

interface AparenciaTabProps {
  preferences: AppPreferences;
  updatePreferences: (prefs: Partial<AppPreferences>) => void;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
}

export const AparenciaTab: React.FC<AparenciaTabProps> = ({
  preferences,
  updatePreferences,
  setHasUnsavedChanges,
}) => {
  return (
    <div className="space-y-6 animate-in fade-in">
      
      {/* Header da Seção */}
      <div className="flex items-center justify-between pb-2 border-b border-zinc-200/60 dark:border-[#242730]">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Palette className="w-5 h-5 text-indigo-500" />
            Aparência & Preferências Visuais
          </h2>
          <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
            Ajuste o esquema de cores de destaque, moeda padrão e visibilidade de valores.
          </p>
        </div>
      </div>

      {/* Card 1: Tema de Cor de Acento */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Cor de Acento do Sistema
            </h3>
            <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
              Define a tonalidade principal aplicada em botões, destaques e iluminações
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {[
            { id: 'indigo', label: 'Índigo Real', desc: 'Moderno & Fintech', color: '#4f46e5' },
            { id: 'emerald', label: 'Esmeralda', desc: 'Orgânico & Finanças', color: '#059669' },
            { id: 'cyan', label: 'Ciano Neón', desc: 'Vibrante & Tech', color: '#0891b2' },
            { id: 'rose', label: 'Rosa Elétrico', desc: 'Elegante & Quente', color: '#e11d48' },
            { id: 'amber', label: 'Âmbar Dourado', desc: 'Premium & Gold', color: '#d97706' },
          ].map(t => {
            const isSelected = preferences.accentTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  triggerThemeTransition();
                  updatePreferences({ accentTheme: t.id as any });
                  setHasUnsavedChanges(true);
                }}
                className={`relative p-3.5 rounded-2xl text-center flex flex-col items-center gap-2 transition-all duration-300 cursor-pointer border overflow-hidden group ${
                  isSelected
                    ? 'bg-zinc-50 dark:bg-zinc-800/90 border-2 shadow-md -translate-y-0.5'
                    : 'bg-zinc-50/80 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] hover:border-zinc-300 dark:hover:border-zinc-700 hover:-translate-y-0.5'
                }`}
                style={isSelected ? { borderColor: t.color, boxShadow: `0 8px 20px -6px ${t.color}40` } : {}}
              >
                {isSelected && (
                  <motion.div
                    layoutId="accentThemeGlow"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 opacity-10 pointer-events-none"
                    style={{ background: `radial-gradient(circle at 50% 0%, ${t.color}, transparent 75%)` }}
                  />
                )}
                <div 
                  className="relative z-10 w-8 h-8 rounded-full border-2 border-white/80 shadow-md flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                  style={{ backgroundColor: t.color }}
                >
                  {isSelected && <Check className="w-4 h-4 text-white stroke-3 animate-in zoom-in-50 duration-200" />}
                </div>
                <div className="relative z-10">
                  <span className="text-xs font-semibold block text-zinc-900 dark:text-zinc-100">{t.label}</span>
                  <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 block mt-0.5">{t.desc}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 2: Moeda Principal */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
            <Globe className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Moeda Principal do Sistema
            </h3>
            <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
              Formatação monetária exibida nos cards, faturas e relatórios
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { id: 'BRL', label: 'Real Brasileiro', symbol: 'R$', example: 'R$ 1.500,00' },
            { id: 'USD', label: 'Dólar Americano', symbol: '$', example: '$ 1,500.00' },
            { id: 'EUR', label: 'Euro Europeu', symbol: '€', example: '€ 1.500,00' },
            { id: 'GBP', label: 'Libra Esterlina', symbol: '£', example: '£ 1,500.00' },
          ].map(c => {
            const isSelected = preferences.currency === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  updatePreferences({ currency: c.id as any });
                  setHasUnsavedChanges(true);
                }}
                className={`p-4 text-center rounded-2xl transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-500/20'
                    : 'bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#262a35]'
                }`}
              >
                <span className={`text-base font-semibold block font-mono-numbers ${isSelected ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}`}>
                  {c.symbol}
                </span>
                <span className="text-xs font-semibold block mt-1">{c.label}</span>
                <span className={`text-[10px] font-bold block mt-0.5 ${isSelected ? 'text-indigo-100' : 'text-zinc-400'}`}>
                  Ex: {c.example}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 3: Modo Privacidade & Alerta de Vencimento (2 Colunas) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Modo Privacidade */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3 pb-2 border-b border-zinc-200/50 dark:border-white/10">
              <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                {preferences.privacyMode ? <EyeOff className="w-5 h-5 text-rose-500" /> : <Eye className="w-5 h-5 text-indigo-500" />}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Modo Privacidade
                </h3>
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                  Oculta valores na tela
                </p>
              </div>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
              Substitui todos os saldos e lançamentos por <code className="text-indigo-600 dark:text-indigo-400 font-mono font-bold bg-indigo-500/10 px-1 py-0.5 rounded">{getCurrencySymbol(preferences.currency)} •••••</code>, ideal para usar em locais públicos.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {preferences.privacyMode ? 'Modo Privacidade Ativado' : 'Modo Privacidade Desativado'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.privacyMode}
              aria-label="Alternar Modo Privacidade"
              onClick={() => {
                updatePreferences({ privacyMode: !preferences.privacyMode });
                setHasUnsavedChanges(true);
              }}
              className={`w-14 h-7 rounded-full transition-all relative p-1 cursor-pointer shrink-0 ${
                preferences.privacyMode ? 'bg-indigo-600' : 'bg-zinc-300 dark:bg-zinc-700'
              }`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow-md transition-all ${preferences.privacyMode ? 'translate-x-7' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>

        {/* Alerta de Vencimento */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3 pb-2 border-b border-zinc-200/50 dark:border-white/10">
              <div className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Bell className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Alerta de Vencimento
                </h3>
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                  Aviso prévio para faturas pendentes
                </p>
              </div>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
              Quantidade de dias de antecedência para destacar faturas prestes a vencer em amarelo na lista.
            </p>
          </div>

          <div className="grid grid-cols-4 gap-1.5 bg-zinc-100 dark:bg-[#181b21] p-1.5 rounded-2xl border border-zinc-200 dark:border-[#242730]">
            {[3, 5, 7, 10].map(days => (
              <button
                key={days}
                type="button"
                onClick={() => {
                  updatePreferences({ reminderDays: days });
                  setHasUnsavedChanges(true);
                }}
                className={`py-2 px-2 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap text-center ${
                  preferences.reminderDays === days
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {days} dias
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};
