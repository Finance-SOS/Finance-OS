import React from 'react';
import { motion } from 'motion/react';
import { formatCurrency } from '../../lib/utils';
import { Wallet, ArrowUpRight, ArrowDownRight, PiggyBank, Sparkles, Plus, ShoppingBag } from 'lucide-react';

interface CashFlowHeroProps {
  hasIncome: boolean;
  income: number;
  expense: number;
  netBalance: number;
  savingsRate: number;
  monthName: string;
  year: number;
  onOpenNewIncome?: () => void;
  onNavigateToPlanning?: () => void;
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
  onNavigateToPlanning,
}) => {
  if (!hasIncome) {
    return (
      <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-indigo-500/5 blur-2xl pointer-events-none" />
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
            <Sparkles className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              Ative o Balanço Mensal de {monthName} {year}
            </h3>
            <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 mt-0.5">
              Cadastre seu salário ou entradas do mês para calcular automaticamente o Saldo Líquido, Taxa de Poupança e folga para Compras Futuras.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
          {onNavigateToPlanning && (
            <button
              type="button"
              onClick={onNavigateToPlanning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-zinc-200 font-black text-xs transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-violet-500" />
              <span>Simular Compras</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-500/20 font-black text-xs transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Cadastrar Entrada / Salário</span>
          </button>
        </div>
      </div>
    );
  }

  const expenseRatio = income > 0 ? Math.min(100, Math.max(0, (expense / income) * 100)) : 0;

  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xs p-5 sm:p-6 transition-all relative overflow-hidden">
      {/* Subtle Ambient Accent Glow */}
      <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-indigo-500/5 dark:bg-indigo-500/10 blur-3xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-white/10 relative z-10">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-linear-to-tr from-indigo-600/15 to-violet-600/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/25 shadow-2xs">
            <Wallet className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2 flex-wrap">
              <span>Balanço Mensal & Fluxo de Caixa</span>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                {monthName} {year}
              </span>
            </h2>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
              Visão executiva de entradas, faturas comprometidas e margem livre
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onNavigateToPlanning && (
            <button
              type="button"
              onClick={onNavigateToPlanning}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-500/25 font-black text-xs transition-colors cursor-pointer"
              title="Planejar e simular impacto de compras futuras"
            >
              <ShoppingBag className="w-3.5 h-3.5 stroke-[2.2]" />
              <span>Planejar Compra</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-black text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>+ Receita</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 relative z-10">
        {/* Receitas */}
        <motion.div
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/80 hover:border-emerald-500/40 hover:shadow-md transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1.5">
            <span>Receitas Totais</span>
            <div className="w-6 h-6 rounded-lg bg-emerald-500/15 flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500 stroke-[2.5]" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono-numbers">
            +{formatCurrency(income)}
          </p>
        </motion.div>

        {/* Faturas / Despesas */}
        <motion.div
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/80 hover:border-rose-500/40 hover:shadow-md transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1.5">
            <span>Faturas do Mês</span>
            <div className="w-6 h-6 rounded-lg bg-rose-500/15 flex items-center justify-center">
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-500 stroke-[2.5]" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 font-mono-numbers">
            -{formatCurrency(expense)}
          </p>
        </motion.div>

        {/* Saldo Líquido */}
        <motion.div
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/80 hover:border-indigo-500/40 hover:shadow-md transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1.5">
            <span>Saldo Líquido</span>
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
              netBalance >= 0 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}>
              {netBalance >= 0 ? 'Superávit' : 'Déficit'}
            </span>
          </div>
          <p className={`text-xl sm:text-2xl font-black font-mono-numbers ${
            netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}>
            {formatCurrency(netBalance)}
          </p>
        </motion.div>

        {/* Taxa de Poupança */}
        <motion.div
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800/80 hover:border-indigo-500/40 hover:shadow-md transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
            <span>Taxa de Poupança</span>
            <PiggyBank className="w-4 h-4 text-indigo-500 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <p className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono-numbers">
                {savingsRate.toFixed(1)}%
              </p>
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500">
                {expenseRatio.toFixed(0)}% comprometido
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 mt-1.5 overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, Math.max(0, savingsRate))}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full bg-linear-to-r from-indigo-500 to-emerald-500 rounded-full"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
