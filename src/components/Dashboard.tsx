import React, { useMemo } from 'react';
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
  CircleEllipsis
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
}

const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-[#111726] p-3.5 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 text-xs min-w-44">
        <p className="font-extrabold text-slate-500 dark:text-zinc-400 mb-2 uppercase tracking-widest text-[10px]">{label}</p>
        <div className="flex flex-col gap-1.5">
          {payload.map((p: any, i: number) => {
            return (
              <div key={i} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full shadow-xs" style={p.payload.color ? { backgroundColor: p.payload.color } : { backgroundColor: '#f43f5e' }} />
                  <span className="font-bold text-slate-700 dark:text-zinc-200">{p.name}</span>
                </div>
                <span className="font-extrabold font-mono-numbers text-rose-600 dark:text-rose-400">
                  {formatCurrency(p.value)}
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
  currentMonthExpense,
  previousMonthsAverageExpense,
  selectedMonth,
  selectedYear
}: DashboardProps) {

  const { categories: customCats } = useSettings();

  // Metrics calculations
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
      .map(([name, value]) => {
        const found = customCats.find(c => c.id === name);
        return {
          name: found ? found.label : name,
          value,
          color: found ? found.color : '#6366f1'
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions, customCats]);

  // 6-Month historical bar chart
  const barData = useMemo(() => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      let d = new Date(selectedYear, selectedMonth - i, 1);
      let y = d.getFullYear();
      let m = d.getMonth();
      
      let totalExpense = 0;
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

          if (tx.type !== 'income') totalExpense += amt;
        }
      });
      data.push({ name: `${months[m]}/${y.toString().slice(-2)}`, Despesas: totalExpense });
    }
    return data;
  }, [transactions, selectedMonth, selectedYear]);

  return (
    <div className="flex flex-col gap-6 w-full pb-8">
      
      {/* =========================================================================
          ROW 1: EXECUTIVE KPI STATS (4 Modern Layered Fintech Cards)
          ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        
        {/* Card 1: Total em Faturas */}
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-rose-500 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-5 sm:p-6 flex flex-col justify-between group transition-all">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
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
            <span className="font-bold text-slate-700 dark:text-zinc-300">
              {months[selectedMonth]} {selectedYear}
            </span>
          </div>
        </div>

        {/* Card 2: Faturas Pendentes (A Pagar) */}
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-amber-500 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-5 sm:p-6 flex flex-col justify-between group transition-all">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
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
            <span className={`font-bold ${pendingTotal > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {pendingTotal > 0 ? 'Atenção ao prazo' : 'Em dia'}
            </span>
          </div>
        </div>

        {/* Card 3: Faturas Liquidadas (Pagas) */}
        <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-emerald-500 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-5 sm:p-6 flex flex-col justify-between group transition-all">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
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
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{paidPercentage.toFixed(0)}%</span>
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
          ROW 2: CHARTS SECTION (Modern Donut & Dual-Gradient Bar Chart)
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
                  Distribuição e peso de cada categoria no mês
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
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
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

          {/* Category Chips Bar */}
          <div className="pt-4 border-t border-slate-200/60 dark:border-white/10 flex flex-wrap gap-2">
            {pieData.map((entry, index) => {
              const pct = currentMonthExpense > 0 ? ((entry.value / currentMonthExpense) * 100).toFixed(0) : '0';
              return (
                <div 
                  key={index}
                  className="bg-slate-50 dark:bg-[#0d1424] px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs border border-slate-200 dark:border-slate-800 hover:border-indigo-400/40 transition-colors"
                >
                  <span className="w-2.5 h-2.5 rounded-full shadow-xs shrink-0" style={{ backgroundColor: entry.color }} />
                  <span className="font-bold text-slate-800 dark:text-zinc-200 truncate max-w-32">{entry.name}</span>
                  <span className="font-mono-numbers text-[11px] font-extrabold text-slate-500 dark:text-zinc-400">
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 6-Month Evolution Bar Chart (5 cols on large screens) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs hover:border-slate-300 dark:hover:border-slate-700 p-6 flex flex-col justify-between transition-all">
          <div className="flex items-center justify-between pb-4 mb-2 border-b border-slate-200/60 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/20">
                <BarChart3 className="w-4.5 h-4.5 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
                  Evolução Semestral
                </h3>
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                  Histórico consolidado dos últimos 6 meses
                </p>
              </div>
            </div>
          </div>

          <div className="min-h-70 my-2">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData} margin={{ top: 15, right: 10, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="barGradientExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.95}/>
                    <stop offset="100%" stopColor="#818cf8" stopOpacity={0.45}/>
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
                  dataKey="Despesas" 
                  name="Faturas" 
                  fill="url(#barGradientExpense)" 
                  radius={[8, 8, 2, 2]} 
                  maxBarSize={38} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-4 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-zinc-400">
            <span>Tendência de faturamento</span>
            <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
              Média: {formatCurrency(previousMonthsAverageExpense)}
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

            <span className="text-xs font-black px-3 py-1 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-zinc-300 hidden sm:inline-block">
              Top 5 Lançamentos
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topExpenses.map((tx, idx) => {
              const catLabel = getCategoryLabel(tx.category || 'outros');
              const catColor = getCategoryColor(tx.category || 'outros');

              return (
                <div 
                  key={tx.id || idx}
                  className="bg-slate-50 dark:bg-[#0d1424] p-4 rounded-2xl flex flex-col justify-between border border-slate-200 dark:border-slate-800 hover:border-indigo-400/50 transition-all hover:-translate-y-0.5"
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
