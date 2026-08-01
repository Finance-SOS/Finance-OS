import React, { useState, useEffect, useMemo } from 'react';
import { Transaction, TransactionCategory } from '../types';
import { categoryLabels, categoryColors } from '../lib/constants';
import { formatCurrency } from '../lib/utils';
import { Save, AlertCircle } from 'lucide-react';

interface BudgetSettingsProps {
  filteredTransactions: Transaction[];
}

export function BudgetSettings({ filteredTransactions }: BudgetSettingsProps) {
  const [budgets, setBudgets] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('user_budgets');
    return saved ? JSON.parse(saved) : {};
  });

  const [editValues, setEditValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    Object.entries(categoryLabels).forEach(([key]) => {
      initial[key] = '';
    });
    return initial;
  });

  useEffect(() => {
    const initial: Record<string, string> = {};
    Object.entries(categoryLabels).forEach(([key]) => {
      initial[key] = budgets[key]?.toString() || '';
    });
    setEditValues(initial);
  }, [budgets]);

  const spentByCategory = useMemo(() => {
    const totals: Record<string, number> = {};
    filteredTransactions.forEach(tx => {
      const cat = tx.category || 'outros';
      totals[cat] = (totals[cat] || 0) + (tx.amount || 0);
    });
    return totals;
  }, [filteredTransactions]);

  const handleSave = (category: string) => {
    const value = parseFloat(editValues[category]);
    const newBudgets = { ...budgets };
    if (!isNaN(value) && value > 0) {
      newBudgets[category] = value;
    } else {
      delete newBudgets[category];
    }
    setBudgets(newBudgets);
    localStorage.setItem('user_budgets', JSON.stringify(newBudgets));
  };

  return (
    <div className="glass-card p-6 md:p-8 w-full">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-zinc-800/80">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-zinc-100">Orçamento Mensal</h2>
          <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-0.5">Defina limites teto de gastos por categoria</p>
        </div>
        <div className="group relative ml-auto">
          <AlertCircle className="w-5 h-5 text-slate-400 dark:text-zinc-500 cursor-help" />
          <div className="absolute right-0 bottom-full mb-2 w-64 p-3 bg-slate-900 dark:bg-zinc-800 text-xs font-medium text-white rounded-xl shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-20">
            Defina limites por categoria. O progresso é acompanhado em tempo real pelas despesas efetuadas no mês.
          </div>
        </div>
      </div>

      <div className="space-y-5">
        {Object.entries(categoryLabels).map(([catKey, label]) => {
          const limit = budgets[catKey] || 0;
          const spent = spentByCategory[catKey] || 0;
          const percent = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
          const isOverBudget = limit > 0 && spent > limit;
          
          let progressColor = 'bg-gradient-to-r from-indigo-500 to-violet-500';
          if (percent >= 100) progressColor = 'bg-gradient-to-r from-rose-500 to-pink-500';
          else if (percent >= 80) progressColor = 'bg-gradient-to-r from-amber-500 to-orange-500';

          return (
            <div key={catKey} className="flex flex-col gap-3 pb-5 border-b border-slate-100 dark:border-zinc-800/60 last:border-0 last:pb-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-3.5 h-3.5 rounded-full shadow-sm" style={{ backgroundColor: categoryColors[catKey] || '#6366f1' }}></div>
                  <span className="font-bold text-xs text-slate-800 dark:text-zinc-200 capitalize w-36">{label}</span>
                </div>
                
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Limite: R$</span>
                  <input
                    type="number"
                    step="10"
                    placeholder="0.00"
                    className="w-28 bg-slate-100/70 dark:bg-zinc-950/70 border border-slate-200/80 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-bold font-mono-numbers text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                    value={editValues[catKey]}
                    onChange={e => setEditValues(prev => ({ ...prev, [catKey]: e.target.value }))}
                  />
                  <button 
                    onClick={() => handleSave(catKey)}
                    disabled={editValues[catKey] === (budgets[catKey]?.toString() || '')}
                    className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all border border-indigo-200/50 dark:border-indigo-800/40"
                    title="Salvar Limite"
                  >
                    <Save className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {limit > 0 && (
                <div className="flex flex-col gap-1.5 mt-1">
                  <div className="flex justify-between items-center text-xs font-semibold">
                    <span className="text-slate-500 dark:text-zinc-400">
                      Gasto: <strong className="font-mono-numbers text-slate-800 dark:text-zinc-200">{formatCurrency(spent)}</strong> de <span className="font-mono-numbers">{formatCurrency(limit)}</span>
                    </span>
                    <span className={`font-mono-numbers font-bold ${isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-zinc-400'}`}>
                      {percent.toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${progressColor} transition-all duration-500 rounded-full`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  {isOverBudget && (
                    <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                      ⚠️ Limite de orçamento excedido em {formatCurrency(spent - limit)}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
