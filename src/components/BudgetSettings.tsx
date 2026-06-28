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
    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm w-full">
      <div className="flex items-center gap-2 mb-6">
        <h2 className="text-xl font-bold text-zinc-800 dark:text-zinc-100">Orçamento Mensal</h2>
        <div className="group relative">
          <AlertCircle className="w-5 h-5 text-zinc-400 cursor-help" />
          <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 p-2 bg-zinc-800 text-xs text-white rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-10 text-center">
            Defina limites de gastos por categoria. O progresso é calculado com base nas despesas do mês atual.
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {Object.entries(categoryLabels).map(([catKey, label]) => {
          const limit = budgets[catKey] || 0;
          const spent = spentByCategory[catKey] || 0;
          const percent = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
          const isOverBudget = limit > 0 && spent > limit;
          
          let progressColor = 'bg-indigo-500';
          if (percent >= 100) progressColor = 'bg-rose-500';
          else if (percent >= 80) progressColor = 'bg-amber-500';

          return (
            <div key={catKey} className="flex flex-col gap-3 pb-6 border-b border-zinc-100 dark:border-zinc-800/60 last:border-0 last:pb-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: categoryColors[catKey] || '#888' }}></div>
                  <span className="font-semibold text-zinc-700 dark:text-zinc-200 capitalize w-32">{label}</span>
                </div>
                
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Limite: R$</span>
                  <input
                    type="number"
                    step="10"
                    placeholder="0.00"
                    className="w-24 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                    value={editValues[catKey]}
                    onChange={e => setEditValues(prev => ({ ...prev, [catKey]: e.target.value }))}
                  />
                  <button 
                    onClick={() => handleSave(catKey)}
                    disabled={editValues[catKey] === (budgets[catKey]?.toString() || '')}
                    className="p-1.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title="Salvar Limite"
                  >
                    <Save className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {limit > 0 && (
                <div className="flex flex-col gap-1 w-full pl-7">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-zinc-500 dark:text-zinc-400">Gasto: {formatCurrency(spent)}</span>
                    <span className={isOverBudget ? 'text-rose-500 font-bold' : 'text-zinc-500 dark:text-zinc-400'}>
                      {percent.toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
