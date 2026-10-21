import React from 'react';
import { formatCurrency } from '../../lib/utils';
import { Wallet, ArrowUpRight, ArrowDownRight, PiggyBank, Sparkles, Plus } from 'lucide-react';

interface CashFlowHeroProps {
  hasIncome: boolean;
  income: number;
  expense: number;
  netBalance: number;
  savingsRate: number;
  monthName: string;
  year: number;
  onOpenNewIncome?: () => void;
}

export const CashFlowHero: React.FC<CashFlowHeroProps> = ({
  hasIncome,
  income,
  expense,
  netBalance,
  savingsRate,
  monthName,
  year,
  onOpenNewIncome,
}) => {
  if (!hasIncome) {
    return (
      <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 stroke-[2.2]" />
          </div>
          <p className="text-xs font-bold text-slate-600 dark:text-zinc-300">
            Nenhuma receita cadastrada em {monthName} {year}. Cadastre suas fontes de renda para visualizar o Balanço Líquido e a Taxa de Poupança.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewIncome}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 font-black text-xs transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          Cadastrar Entrada / Salário
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs p-5 sm:p-6 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20">
            <Wallet className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              Balanço Mensal & Fluxo de Caixa
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                Consolidado
              </span>
            </h2>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
              Resumo das entradas, faturas e saldo líquido de {monthName} {year}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-black text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            + Receita
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
        {/* Receitas */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
            <span>Receitas Totais</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-500 stroke-[2.5]" />
          </div>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono-numbers">
            +{formatCurrency(income)}
          </p>
        </div>

        {/* Faturas / Despesas */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
            <span>Faturas do Mês</span>
            <ArrowDownRight className="w-4 h-4 text-rose-500 stroke-[2.5]" />
          </div>
          <p className="text-xl font-black text-rose-600 dark:text-rose-400 font-mono-numbers">
            -{formatCurrency(expense)}
          </p>
        </div>

        {/* Saldo Líquido */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
            <span>Saldo Líquido</span>
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
              netBalance >= 0 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}>
              {netBalance >= 0 ? 'Superávit' : 'Déficit'}
            </span>
          </div>
          <p className={`text-xl font-black font-mono-numbers ${
            netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}>
            {formatCurrency(netBalance)}
          </p>
        </div>

        {/* Taxa de Poupança */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
            <span>Taxa de Poupança</span>
            <PiggyBank className="w-4 h-4 text-indigo-500 stroke-[2.5]" />
          </div>
          <div>
            <p className="text-xl font-black text-indigo-600 dark:text-indigo-400 font-mono-numbers">
              {savingsRate.toFixed(1)}%
            </p>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 mt-1.5 overflow-hidden">
              <div 
                className="h-full bg-indigo-500 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, savingsRate))}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
