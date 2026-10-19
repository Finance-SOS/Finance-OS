import React, { useState, useEffect, useMemo } from 'react';
import { Transaction } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { useSettings, getCategoryLabel, getCategoryColor } from '../lib/settings';
import { 
  Receipt, 
  TrendingDownIcon, 
  TrendingUpIcon, 
  PieChart as PieIcon, 
  BarChart3, 
  Clock, 
  CheckCircle2, 
  CalendarDays,
  Sparkles,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  CreditCard,
  CircleEllipsis,
  Wallet,
  AlertTriangle,
  Check,
  ChevronRight,
  Plus,
  Target,
  ArrowDownRight,
  PiggyBank
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface DashboardProps {
  transactions: Transaction[];
  filteredTransactions: Transaction[];
  currentMonthIncome?: number;
  currentMonthExpense: number;
  currentMonthBalance?: number;
  previousMonthsAverageExpense: number;
  selectedMonth: number;
  selectedYear: number;
  onNavigateToTransactions?: (filters?: { status?: string; category?: string }) => void;
  onUpdateTransaction?: (tx: Transaction) => void;
  onOpenNewTransaction?: (type?: 'expense' | 'income') => void;
}

const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// =========================================================================
// 1. REFINED TOOLTIP: Dynamic colors, percentage display, no empty header
// =========================================================================
interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
  totalExpense?: number;
}

const CustomTooltip = ({ active, payload, label, totalExpense = 0 }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-[#111726] p-3.5 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 text-xs min-w-44 transition-all z-50">
        {label && (
          <p className="font-extrabold text-slate-500 dark:text-zinc-400 mb-2 uppercase tracking-widest text-[10px]">
            {label}
          </p>
        )}
        <div className="flex flex-col gap-2">
          {payload.map((p: any, i: number) => {
            const isIncome = p.dataKey === 'Receitas' || p.name === 'Receitas';
            const itemColor = p.payload?.color || p.color || (isIncome ? '#10b981' : '#f43f5e');
            
            // Calculate percentage if available
            let pctString = '';
            if (p.payload?.percent !== undefined) {
              pctString = ` (${(p.payload.percent * 100).toFixed(1)}%)`;
            } else if (totalExpense > 0 && !isIncome && typeof p.value === 'number') {
              const calcPct = (p.value / totalExpense) * 100;
              if (calcPct > 0) pctString = ` (${calcPct.toFixed(1)}%)`;
            }

            return (
              <div key={i} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-2.5 h-2.5 rounded-full shadow-xs shrink-0" 
                    style={{ backgroundColor: itemColor }} 
                  />
                  <span className="font-bold text-slate-700 dark:text-zinc-200">
                    {p.name}
                  </span>
                </div>
                <span 
                  className="font-black font-mono-numbers"
                  style={{ color: itemColor }}
                >
                  {formatCurrency(p.value)}{pctString}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

export const Dashboard = React.memo(function Dashboard({ 
  transactions, 
  filteredTransactions, 
  currentMonthIncome = 0,
  currentMonthExpense,
  currentMonthBalance,
  previousMonthsAverageExpense,
  selectedMonth,
  selectedYear,
  onNavigateToTransactions,
  onUpdateTransaction,
  onOpenNewTransaction
}: DashboardProps) {

  const { categories: customCats } = useSettings();

  // Metrics calculations
  const income = currentMonthIncome || 0;
  const expense = currentMonthExpense || 0;
  const netBalance = currentMonthBalance !== undefined ? currentMonthBalance : (income - expense);
  const savingsRate = income > 0 ? Math.max(0, ((income - expense) / income) * 100) : 0;
  const hasIncome = income > 0;

  const diffPercentage = previousMonthsAverageExpense > 0 
    ? ((currentMonthExpense - previousMonthsAverageExpense) / previousMonthsAverageExpense) * 100 
    : 0;
  const isHigherThanAverage = currentMonthExpense > previousMonthsAverageExpense;
  const diffAbsolute = Math.abs(currentMonthExpense - previousMonthsAverageExpense);

  // Pending / Unpaid invoices
  const pendingInvoices = useMemo(() => {
    return filteredTransactions.filter(tx => tx.isPaid === false && tx.type !== 'income');
  }, [filteredTransactions]);

  const pendingTotal = useMemo(() => {
    return pendingInvoices.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  }, [pendingInvoices]);

  // Paid invoices
  const paidInvoices = useMemo(() => {
    return filteredTransactions.filter(tx => tx.isPaid === true && tx.type !== 'income');
  }, [filteredTransactions]);

  const paidTotal = useMemo(() => {
    return paidInvoices.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  }, [paidInvoices]);

  const paidPercentage = currentMonthExpense > 0 
    ? Math.min(100, (paidTotal / currentMonthExpense) * 100) 
    : 100;

  // =========================================================================
  // 6. UPCOMING & OVERDUE INVOICES (Alertas de Vencimento com Ação Rápida)
  // =========================================================================
  const upcomingInvoices = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return filteredTransactions
      .filter(tx => tx.type !== 'income' && tx.isPaid === false && tx.date)
      .map(tx => {
        const parts = tx.date.split('-');
        if (parts.length < 3) return null;
        const [y, m, d] = parts.map(Number);
        const dueDate = new Date(y, m - 1, d);
        dueDate.setHours(0, 0, 0, 0);
        const diffMs = dueDate.getTime() - today.getTime();
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

        let urgency: 'overdue' | 'today' | 'soon' | 'later' = 'later';
        if (diffDays < 0) urgency = 'overdue';
        else if (diffDays === 0) urgency = 'today';
        else if (diffDays <= 5) urgency = 'soon';

        return {
          ...tx,
          diffDays,
          urgency
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null && item.urgency !== 'later')
      .sort((a, b) => a.diffDays - b.diffDays);
  }, [filteredTransactions]);

  const overdueCount = useMemo(() => upcomingInvoices.filter(tx => tx.urgency === 'overdue').length, [upcomingInvoices]);
  const dueTodayCount = useMemo(() => upcomingInvoices.filter(tx => tx.urgency === 'today').length, [upcomingInvoices]);
  const dueSoonCount = useMemo(() => upcomingInvoices.filter(tx => tx.urgency === 'soon').length, [upcomingInvoices]);

  // =========================================================================
  // 4. MONTHLY BUDGET MONITORING (Orçamentos por Categoria)
  // =========================================================================
  const [budgets, setBudgets] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('user_budgets');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('user_budgets');
        setBudgets(saved ? JSON.parse(saved) : {});
      } catch {
        setBudgets({});
      }
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('settings-updated', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('settings-updated', handleSync);
    };
  }, []);

  const budgetMetrics = useMemo(() => {
    const activeEntries = Object.entries(budgets).filter(([, val]) => Number(val) > 0);
    const totalBudget = activeEntries.reduce((sum, [, val]) => sum + Number(val), 0);

    const categorySpendMap: Record<string, number> = {};
    filteredTransactions.forEach(tx => {
      if (tx.type === 'income') return;
      const cat = tx.category || 'outros';
      categorySpendMap[cat] = (categorySpendMap[cat] || 0) + (tx.amount || 0);
    });

    const totalBudgetSpent = activeEntries.reduce((sum, [catKey]) => {
      return sum + (categorySpendMap[catKey] || 0);
    }, 0);

    const percentage = totalBudget > 0 ? (totalBudgetSpent / totalBudget) * 100 : 0;
    const isOver = totalBudgetSpent > totalBudget && totalBudget > 0;
    const remaining = Math.max(0, totalBudget - totalBudgetSpent);

    const categoryAlerts = activeEntries.map(([catKey, limit]) => {
      const spent = categorySpendMap[catKey] || 0;
      const catPct = limit > 0 ? (spent / limit) * 100 : 0;
      const catLabel = getCategoryLabel(catKey);
      const catColor = getCategoryColor(catKey);
      return {
        catKey,
        catLabel,
        catColor,
        limit,
        spent,
        catPct,
        isOver: spent > limit
      };
    }).sort((a, b) => b.catPct - a.catPct);

    return {
      hasBudgets: activeEntries.length > 0,
      totalBudget,
      totalBudgetSpent,
      percentage,
      isOver,
      remaining,
      categoryAlerts
    };
  }, [budgets, filteredTransactions]);

  // Top 5 largest expenses of the current period
  const topExpenses = useMemo(() => {
    return [...filteredTransactions]
      .filter(tx => tx.type !== 'income')
      .sort((a, b) => (b.amount || 0) - (a.amount || 0))
      .slice(0, 5);
  }, [filteredTransactions]);

  // Pie chart by Category
  const pieData = useMemo(() => {
    const totals: Record<string, number> = {};
    filteredTransactions.forEach(tx => {
      if (tx.type === 'income') return;
      const cat = tx.category || 'outros';
      totals[cat] = (totals[cat] || 0) + (tx.amount || 0);
    });
    return Object.entries(totals)
      .filter(([, value]) => value > 0)
      .map(([id, value]) => {
        const found = customCats.find(c => c.id === id);
        return {
          id,
          name: found ? found.label : getCategoryLabel(id),
          value,
          color: found ? found.color : getCategoryColor(id)
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions, customCats]);

  // =========================================================================
  // 3. DUAL-BAR 6-MONTH CHART (Receitas vs Faturas)
  // =========================================================================
  const barData = useMemo(() => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      let d = new Date(selectedYear, selectedMonth - i, 1);
      let y = d.getFullYear();
      let m = d.getMonth();
      
      let totalExpense = 0;
      let totalIncome = 0;

      transactions.forEach(tx => {
        const isConcreteSibling = tx.recurrence && tx.recurrence !== tx.id && !['mensal', 'semanal', 'anual'].includes(tx.recurrence);
        if (!tx || !tx.date || typeof tx.date !== 'string' || isConcreteSibling) return;

        const parts = tx.date.split('-');
        if (parts.length >= 2) {
          const txYear = parseInt(parts[0], 10);
          const txMonth = parseInt(parts[1], 10) - 1;
          const monthDiff = (y - txYear) * 12 + (m - txMonth);
          
          let amt = 0;
          if (tx.isFixed && monthDiff >= 0) amt = tx.amount || 0;
          else if (tx.totalInstallments && tx.totalInstallments > 1) {
            const inst = (tx.currentInstallment || 1) + monthDiff;
            if (inst >= 1 && inst <= tx.totalInstallments) amt = tx.amount || 0;
          } else if (monthDiff === 0) {
            amt = tx.amount || 0;
          }

          if (tx.type === 'income') {
            totalIncome += amt;
          } else {
            totalExpense += amt;
          }
        }
      });

      data.push({ 
        name: `${months[m]}/${y.toString().slice(-2)}`, 
        Faturas: totalExpense,
        Receitas: totalIncome
      });
    }
    return data;
  }, [transactions, selectedMonth, selectedYear]);

  return (
    <div className="flex flex-col gap-6 w-full pb-8">

      {/* =========================================================================
          2. CASH FLOW HERO BAR (Receitas, Despesas, Saldo Líquido e Poupança)
          ========================================================================= */}
      {hasIncome ? (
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
                  Resumo das entradas, faturas e saldo líquido de {months[selectedMonth]} {selectedYear}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={() => onOpenNewTransaction?.('income')}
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
      ) : (
        <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 stroke-[2.2]" />
            </div>
            <p className="text-xs font-bold text-slate-600 dark:text-zinc-300">
              Nenhuma receita cadastrada em {months[selectedMonth]} {selectedYear}. Cadastre suas fontes de renda para visualizar o Balanço Líquido e a Taxa de Poupança.
            </p>
          </div>
          <button
            onClick={() => onOpenNewTransaction?.('income')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 font-black text-xs transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            Cadastrar Entrada / Salário
          </button>
        </div>
      )}

      {/* =========================================================================
          6. UPCOMING & OVERDUE INVOICE ALERT BANNER (Atenção aos Vencimentos)
          ========================================================================= */}
      {upcomingInvoices.length > 0 && (
        <div className="bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/30 rounded-2xl p-5 shadow-xs transition-all">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-500/20">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0">
                <AlertTriangle className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                  Alertas de Vencimento
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                    {upcomingInvoices.length} {upcomingInvoices.length === 1 ? 'fatura requer atenção' : 'faturas requerem atenção'}
                  </span>
                </h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                  {overdueCount > 0 && <span className="text-rose-600 dark:text-rose-400 font-black mr-2">⚠️ {overdueCount} atrasada(s)</span>}
                  {dueTodayCount > 0 && <span className="text-amber-600 dark:text-amber-400 font-black mr-2">🚨 {dueTodayCount} vence(m) hoje</span>}
                  {dueSoonCount > 0 && <span className="text-blue-600 dark:text-blue-400 font-black">⏳ {dueSoonCount} vence(m) nos próximos 5 dias</span>}
                </p>
              </div>
            </div>

            <button
              onClick={() => onNavigateToTransactions?.({ status: 'pending' })}
              className="text-xs font-black text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
            >
              Ver todas as pendentes <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3">
            {upcomingInvoices.slice(0, 6).map((tx) => {
              const catColor = getCategoryColor(tx.category || 'outros');
              const catLabel = getCategoryLabel(tx.category || 'outros');

              let badgeText = '';
              let badgeClass = '';
              if (tx.urgency === 'overdue') {
                badgeText = `Atrasada há ${Math.abs(tx.diffDays)} dia(s)`;
                badgeClass = 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
              } else if (tx.urgency === 'today') {
                badgeText = 'Vence Hoje!';
                badgeClass = 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40 animate-pulse';
              } else {
                badgeText = `Vence em ${tx.diffDays} dia(s)`;
                badgeClass = 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
              }

              return (
                <div 
                  key={tx.id}
                  className="bg-white dark:bg-[#111726] border border-amber-500/20 dark:border-amber-500/20 p-3.5 rounded-xl shadow-xs flex flex-col justify-between gap-3 hover:border-amber-500/50 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span 
                        className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md truncate max-w-28 text-white"
                        style={{ backgroundColor: catColor }}
                      >
                        {catLabel}
                      </span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${badgeClass}`}>
                        {badgeText}
                      </span>
                    </div>

                    <h4 className="text-xs font-black text-slate-900 dark:text-zinc-100 truncate mb-1" title={tx.description}>
                      {tx.description}
                    </h4>
                    <p className="text-[11px] font-bold text-slate-400 dark:text-zinc-500">
                      Vencimento: {formatDate(tx.date)}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                    <span className="text-sm font-black font-mono-numbers text-slate-900 dark:text-white">
                      {formatCurrency(tx.amount)}
                    </span>
                    {onUpdateTransaction && (
                      <button
                        onClick={() => onUpdateTransaction({ ...tx, isPaid: true })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-700 dark:text-emerald-300 hover:text-white text-[11px] font-black border border-emerald-500/30 transition-all cursor-pointer"
                        title="Marcar como liquidada"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      
      {/* =========================================================================
          ROW 1: EXECUTIVE KPI STATS (4 Cards com Interatividade / Drill-Down)
          ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        
        {/* Card 1: Total em Faturas (Click to view all) */}
        <div 
          onClick={() => onNavigateToTransactions?.({ status: 'all' })}
          className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-rose-500 rounded-2xl shadow-xs hover:border-rose-400 dark:hover:border-rose-500 hover:-translate-y-0.5 p-5 sm:p-6 flex flex-col justify-between group transition-all cursor-pointer"
          title="Clique para ver todos os lançamentos"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                Total em Faturas
              </span>
              {previousMonthsAverageExpense > 0 && (
                <div 
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border transition-all ${
                    isHigherThanAverage
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  }`}
                  title="Comparação em relação à média dos últimos 3 meses"
                >
                  {isHigherThanAverage ? <TrendingUpIcon className="w-3 h-3 stroke-[2.5]" /> : <TrendingDownIcon className="w-3 h-3 stroke-[2.5]" />}
                  <span>{Math.abs(diffPercentage).toFixed(1)}%</span>
                </div>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 tracking-tight font-mono-numbers drop-shadow-xs">
                {formatCurrency(currentMonthExpense)}
              </h3>
              <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/20 group-hover:scale-105 transition-transform shrink-0">
                <Receipt className="w-5 h-5 stroke-[2.2]" />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
            <span>{filteredTransactions.length} lançamentos</span>
            <span className="font-bold text-slate-700 dark:text-zinc-300 flex items-center gap-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              Ver tabela <ChevronRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Card 2: Faturas Pendentes (Click to filter pending) */}
        <div 
          onClick={() => onNavigateToTransactions?.({ status: 'pending' })}
          className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-amber-500 rounded-2xl shadow-xs hover:border-amber-400 dark:hover:border-amber-500 hover:-translate-y-0.5 p-5 sm:p-6 flex flex-col justify-between group transition-all cursor-pointer"
          title="Clique para filtrar apenas faturas pendentes"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                Faturas Pendentes
              </span>
              {pendingInvoices.length > 0 ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                  {pendingInvoices.length} {pendingInvoices.length === 1 ? 'aberta' : 'abertas'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="w-3 h-3" />
                  Zerado
                </span>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <h3 className={`text-2xl sm:text-3xl font-black tracking-tight font-mono-numbers drop-shadow-xs ${
                pendingTotal > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}>
                {formatCurrency(pendingTotal)}
              </h3>
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 group-hover:scale-105 transition-transform shrink-0">
                <Clock className="w-5 h-5 stroke-[2.2]" />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
            <span>Aguardando quitação</span>
            <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              Filtrar pendentes <ChevronRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Card 3: Faturas Liquidadas (Click to filter paid) */}
        <div 
          onClick={() => onNavigateToTransactions?.({ status: 'paid' })}
          className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-emerald-500 rounded-2xl shadow-xs hover:border-emerald-400 dark:hover:border-emerald-500 hover:-translate-y-0.5 p-5 sm:p-6 flex flex-col justify-between group transition-all cursor-pointer"
          title="Clique para filtrar apenas faturas pagas"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Faturas Liquidadas
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                {paidPercentage.toFixed(0)}% pago
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight font-mono-numbers drop-shadow-xs">
                {formatCurrency(paidTotal)}
              </h3>
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20 group-hover:scale-105 transition-transform shrink-0">
                <CheckCircle2 className="w-5 h-5 stroke-[2.2]" />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
              <span>{paidInvoices.length} de {filteredTransactions.length} pagas</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                Ver pagas <ChevronRight className="w-3 h-3" />
              </span>
            </div>
            {/* Visual Progress Bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-200/70 dark:bg-white/10 overflow-hidden">
              <div 
                className="h-full bg-linear-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${paidPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 4: Média Histórica (3 Meses) */}
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-indigo-500 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-5 sm:p-6 flex flex-col justify-between group transition-all">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Média Trimestral
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                3 meses
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono-numbers drop-shadow-xs">
                {formatCurrency(previousMonthsAverageExpense)}
              </h3>
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20 group-hover:scale-105 transition-transform shrink-0">
                <CalendarDays className="w-5 h-5 stroke-[2.2]" />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
            <span>Comparativo do mês</span>
            <span className={`font-bold ${isHigherThanAverage ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {isHigherThanAverage ? `+${formatCurrency(diffAbsolute)}` : `-${formatCurrency(diffAbsolute)}`}
            </span>
          </div>
        </div>

      </div>

      {/* =========================================================================
          4. MONTHLY BUDGET MONITORING WIDGET (Acompanhamento de Orçamento e Metas)
          ========================================================================= */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs p-6 transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20 shrink-0">
              <Target className="w-4.5 h-4.5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                Orçamento & Limites de Gastos
                {budgetMetrics.hasBudgets && (
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    budgetMetrics.isOver 
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                      : budgetMetrics.percentage >= 80 
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  }`}>
                    {budgetMetrics.percentage.toFixed(0)}% do teto
                  </span>
                )}
              </h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                {budgetMetrics.hasBudgets 
                  ? 'Acompanhamento do teto mensal estabelecido para suas categorias'
                  : 'Nenhum teto de gastos configurado para as categorias'}
              </p>
            </div>
          </div>

          <span className="text-xs font-black text-slate-500 dark:text-zinc-400 self-start sm:self-auto">
            {months[selectedMonth]} {selectedYear}
          </span>
        </div>

        {budgetMetrics.hasBudgets ? (
          <div className="pt-5 space-y-4">
            {/* Macro Budget Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-black">
                <span className="text-slate-600 dark:text-zinc-300">
                  Consumido: <strong className="font-mono-numbers text-slate-900 dark:text-white">{formatCurrency(budgetMetrics.totalBudgetSpent)}</strong> de <strong className="font-mono-numbers text-indigo-600 dark:text-indigo-400">{formatCurrency(budgetMetrics.totalBudget)}</strong>
                </span>
                <span className={`font-mono-numbers font-black ${
                  budgetMetrics.isOver ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                }`}>
                  {budgetMetrics.isOver 
                    ? `Estourado por ${formatCurrency(budgetMetrics.totalBudgetSpent - budgetMetrics.totalBudget)}` 
                    : `Disponível: ${formatCurrency(budgetMetrics.remaining)}`}
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden p-0.5 border border-slate-200/60 dark:border-white/10">
                <div 
                  className={`h-full rounded-full transition-all duration-700 ease-out ${
                    budgetMetrics.isOver 
                      ? 'bg-rose-500 animate-pulse' 
                      : budgetMetrics.percentage >= 80 
                        ? 'bg-amber-500' 
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, budgetMetrics.percentage))}%` }}
                />
              </div>
            </div>

            {/* Category Level Budget Chips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {budgetMetrics.categoryAlerts.slice(0, 4).map((cat) => (
                <div 
                  key={cat.catKey}
                  onClick={() => onNavigateToTransactions?.({ category: cat.catKey })}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 hover:border-indigo-400/50 transition-all cursor-pointer"
                  title="Clique para filtrar transações desta categoria"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.catColor }} />
                      <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate">{cat.catLabel}</span>
                    </div>
                    <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-md ${
                      cat.isOver 
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 font-mono-numbers' 
                        : 'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-zinc-300 font-mono-numbers'
                    }`}>
                      {cat.catPct.toFixed(0)}%
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                    <span className="font-mono-numbers text-slate-900 dark:text-zinc-200">{formatCurrency(cat.spent)}</span>
                    <span className="font-mono-numbers text-[10px]">teto {formatCurrency(cat.limit)}</span>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 mt-2 overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${cat.isOver ? 'bg-rose-500' : 'bg-indigo-500'}`}
                      style={{ width: `${Math.min(100, cat.catPct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-bold text-slate-500 dark:text-zinc-400">
            <span>Você ainda não definiu metas de gastos mensais por categoria.</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-black">
              Configure em: Configurações &gt; Categorias & Orçamentos
            </span>
          </div>
        )}
      </div>

      {/* =========================================================================
          ROW 2: CHARTS SECTION (Donut de Categorias & Barras Duplas Semestrais)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Categories Donut Chart with Center Total (7 cols on large screens) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-6 flex flex-col justify-between transition-all">
          <div className="flex items-center justify-between pb-4 mb-2 border-b border-slate-200/60 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                <PieIcon className="w-4.5 h-4.5 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
                  Despesas por Categoria
                </h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                  Distribuição e peso de cada categoria no mês (clique para filtrar)
                </p>
              </div>
            </div>

            <span className="text-xs font-black px-3 py-1 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-zinc-300">
              {pieData.length} categorias ativas
            </span>
          </div>

          {pieData.length > 0 ? (
            <div className="relative min-h-70 flex items-center justify-center my-2">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={72}
                    outerRadius={105}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                    onClick={(entry: any) => onNavigateToTransactions?.({ category: entry?.id || entry?.name })}
                    className="cursor-pointer"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip totalExpense={currentMonthExpense} />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Centered Donut Summary Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Total
                </span>
                <span className="text-base sm:text-lg font-black font-mono-numbers text-slate-900 dark:text-white drop-shadow-xs">
                  {formatCurrency(currentMonthExpense)}
                </span>
              </div>
            </div>
          ) : (
            <div className="min-h-70 flex flex-col items-center justify-center text-slate-400 dark:text-zinc-500 text-xs font-bold gap-2">
              <CircleEllipsis className="w-8 h-8 opacity-40" />
              <span>Nenhuma fatura registrada no período selecionado.</span>
            </div>
          )}

          {/* 5. Category Chips Bar (Click to drill down) */}
          <div className="pt-4 border-t border-slate-200/60 dark:border-white/10 flex flex-wrap gap-2">
            {pieData.map((entry, index) => {
              const pct = currentMonthExpense > 0 ? ((entry.value / currentMonthExpense) * 100).toFixed(0) : '0';
              return (
                <button 
                  key={index}
                  onClick={() => onNavigateToTransactions?.({ category: entry.id || entry.name })}
                  className="bg-slate-50 dark:bg-[#0d1424] px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all cursor-pointer"
                  title={`Filtrar transações de ${entry.name}`}
                >
                  <span className="w-2.5 h-2.5 rounded-full shadow-xs shrink-0" style={{ backgroundColor: entry.color }} />
                  <span className="font-bold text-slate-800 dark:text-zinc-200 truncate max-w-32">{entry.name}</span>
                  <span className="font-mono-numbers text-[11px] font-extrabold text-slate-500 dark:text-zinc-400">
                    {pct}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. 6-Month Dual Bar Chart: Receitas x Faturas (5 cols on large screens) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-6 flex flex-col justify-between transition-all">
          <div className="flex items-center justify-between pb-4 mb-2 border-b border-slate-200/60 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                <BarChart3 className="w-4.5 h-4.5 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
                  Evolução Semestral
                </h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                  Receitas vs Faturas dos últimos 6 meses
                </p>
              </div>
            </div>

            {/* Dual Legend */}
            <div className="flex items-center gap-3 text-[11px] font-black">
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Receitas
              </span>
              <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                Faturas
              </span>
            </div>
          </div>

          <div className="min-h-70 my-2">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData} margin={{ top: 15, right: 10, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="barGradientIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.95}/>
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.6}/>
                  </linearGradient>
                  <linearGradient id="barGradientExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.95}/>
                    <stop offset="100%" stopColor="#e11d48" stopOpacity={0.6}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.18)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 700 }} 
                  dy={8}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 700 }}
                  tickFormatter={(val) => `R$${val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}`}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }}
                  content={<CustomTooltip />} 
                />
                <Bar 
                  dataKey="Receitas" 
                  name="Receitas" 
                  fill="url(#barGradientIncome)" 
                  radius={[6, 6, 2, 2]} 
                  maxBarSize={22} 
                />
                <Bar 
                  dataKey="Faturas" 
                  name="Faturas" 
                  fill="url(#barGradientExpense)" 
                  radius={[6, 6, 2, 2]} 
                  maxBarSize={22} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-4 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-zinc-400">
            <span>Média de faturamento (3m)</span>
            <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
              {formatCurrency(previousMonthsAverageExpense)}
            </span>
          </div>
        </div>

      </div>

      {/* =========================================================================
          ROW 3: TOP EXPENSES HIGHLIGHT PANEL (Maiores Lançamentos do Mês)
          ========================================================================= */}
      {topExpenses.length > 0 && (
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200/60 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
                <CreditCard className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
                  Maiores Faturas do Período
                </h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                  Principais compromissos financeiros ordenados por valor
                </p>
              </div>
            </div>

            <button 
              onClick={() => onNavigateToTransactions?.({ status: 'all' })}
              className="text-xs font-black px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-zinc-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              Top 5 Lançamentos <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topExpenses.map((tx, idx) => {
              const catLabel = getCategoryLabel(tx.category || 'outros');
              const catColor = getCategoryColor(tx.category || 'outros');

              return (
                <div 
                  key={tx.id || idx}
                  onClick={() => onNavigateToTransactions?.({ category: tx.category })}
                  className="bg-slate-50 dark:bg-[#0d1424] p-4 rounded-2xl flex flex-col justify-between border border-slate-200 dark:border-slate-800 hover:border-indigo-400/50 transition-all hover:-translate-y-0.5 cursor-pointer"
                  title="Clique para filtrar esta categoria"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span 
                        className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md truncate max-w-28 text-white"
                        style={{ backgroundColor: catColor }}
                      >
                        {catLabel}
                      </span>
                      {tx.isPaid ? (
                        <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" /> Paga
                        </span>
                      ) : (
                        <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                          <Clock className="w-3 h-3" /> Aberta
                        </span>
                      )}
                    </div>

                    <h4 className="text-xs font-black text-slate-900 dark:text-zinc-100 truncate mb-1" title={tx.description}>
                      {tx.description}
                    </h4>

                    {tx.totalInstallments && tx.totalInstallments > 1 && (
                      <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 block mb-2">
                        Parcela {tx.currentInstallment || 1} de {tx.totalInstallments}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-200/50 dark:border-white/10 flex items-baseline justify-between">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500">
                      {formatDate(tx.date)}
                    </span>
                    <span className="text-sm font-black font-mono-numbers text-slate-900 dark:text-white">
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
});
