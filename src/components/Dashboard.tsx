import React, { useMemo } from 'react';
import { Transaction } from '../types';
import { formatCurrency } from '../lib/utils';
import { useSettings } from '../lib/settings';
import { 
  Receipt, 
  TrendingDownIcon, 
  TrendingUpIcon, 
  ArrowUpFromLine, 
  PieChart as PieIcon, 
  BarChart3, 
  Clock, 
  CheckCircle2, 
  CalendarDays 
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

export function Dashboard({ 
  transactions, 
  filteredTransactions, 
  currentMonthExpense,
  previousMonthsAverageExpense,
  selectedMonth,
  selectedYear
}: DashboardProps) {

  const diffPercentage = previousMonthsAverageExpense > 0 
    ? ((currentMonthExpense - previousMonthsAverageExpense) / previousMonthsAverageExpense) * 100 
    : 0;
  const isHigherThanAverage = currentMonthExpense > previousMonthsAverageExpense;

  const { categories: customCats } = useSettings();

  // Pending / Unpaid invoices calculation for selected period
  const pendingInvoices = useMemo(() => {
    return filteredTransactions.filter(tx => tx.isPaid === false);
  }, [filteredTransactions]);

  const pendingTotal = useMemo(() => {
    return pendingInvoices.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  }, [pendingInvoices]);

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

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-card backdrop-blur-2xl p-4 rounded-2xl shadow-2xl border border-white/60 dark:border-white/20 text-xs min-w-44 animate-in fade-in zoom-in-95 duration-150">
          <p className="font-extrabold text-slate-500 dark:text-zinc-400 mb-2.5 uppercase tracking-widest text-[10px]">{label}</p>
          <div className="flex flex-col gap-2">
            {payload.map((p: any, i: number) => {
              return (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={p.payload.color ? { backgroundColor: p.payload.color } : { backgroundColor: '#f43f5e' }} />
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

  return (
    <div className="flex flex-col gap-6 w-full pb-6">
      {/* Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Total Faturas Card */}
        <div className="glass-card p-6 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-rose-500 via-pink-500 to-amber-500"></div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">Total em Faturas</p>
                {previousMonthsAverageExpense > 0 && (
                  <div className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold backdrop-blur-md border ${
                    isHigherThanAverage 
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30' 
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  }`} title="Comparado à média dos últimos 3 meses">
                    {isHigherThanAverage ? <TrendingUpIcon className="w-3 h-3" /> : <TrendingDownIcon className="w-3 h-3" />}
                    <span>{Math.abs(diffPercentage).toFixed(1)}%</span>
                  </div>
                )}
              </div>
              <h3 className="text-3xl font-black text-rose-600 dark:text-rose-400 tracking-tight font-mono-numbers mt-2 drop-shadow-xs">
                {formatCurrency(currentMonthExpense)}
              </h3>
            </div>
            <div className="w-12 h-12 glass-button text-rose-600 dark:text-rose-400 rounded-2xl flex items-center justify-center border-rose-200/60 dark:border-rose-500/30 shadow-md group-hover:scale-110 transition-transform">
              <Receipt className="w-6 h-6" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-2 pt-3 border-t border-slate-200/50 dark:border-white/10">
            <span>Total consolidado do período selecionado</span>
          </div>
        </div>

        {/* Pending Invoices Card */}
        <div className="glass-card p-6 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-amber-400 via-orange-500 to-rose-500"></div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">Faturas Pendentes</p>
              <h3 className={`text-3xl font-black tracking-tight font-mono-numbers mt-2 drop-shadow-xs ${pendingTotal > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {formatCurrency(pendingTotal)}
              </h3>
            </div>
            <div className="w-12 h-12 glass-button text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center border-amber-200/60 dark:border-amber-500/30 shadow-md group-hover:scale-110 transition-transform">
              {pendingTotal > 0 ? <Clock className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6 text-emerald-500" />}
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-2 pt-3 border-t border-slate-200/50 dark:border-white/10">
            {pendingInvoices.length > 0 ? (
              <span className="text-amber-600 dark:text-amber-400 font-extrabold">{pendingInvoices.length} {pendingInvoices.length === 1 ? 'fatura pendente' : 'faturas pendentes'}</span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">Todas as faturas estão pagas!</span>
            )}
          </div>
        </div>

        {/* 3-Month Average Card */}
        <div className="glass-card p-6 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-indigo-500 via-purple-500 to-cyan-500"></div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-400">Média (Últimos 3 Meses)</p>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono-numbers mt-2 drop-shadow-xs">
                {formatCurrency(previousMonthsAverageExpense)}
              </h3>
            </div>
            <div className="w-12 h-12 glass-button text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center border-indigo-200/60 dark:border-indigo-500/30 shadow-md group-hover:scale-110 transition-transform">
              <CalendarDays className="w-6 h-6" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-2 pt-3 border-t border-slate-200/50 dark:border-white/10">
            <span>Média histórica dos meses anteriores</span>
          </div>
        </div>

      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories Pie Chart */}
        <div className="glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl glass-button flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-sm">
                <PieIcon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-zinc-100">Faturas por Categoria</h3>
            </div>
          </div>
          
          {pieData.length > 0 ? (
            <div className="flex-1 min-h-70 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={68}
                    outerRadius={95}
                    paddingAngle={4}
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
            </div>
          ) : (
            <div className="flex-1 min-h-70 flex items-center justify-center text-slate-400 dark:text-zinc-500 text-sm font-semibold">
              Nenhuma fatura registrada para o período selecionado.
            </div>
          )}
          
          <div className="mt-4 pt-4 border-t border-slate-200/50 dark:border-white/10 flex flex-wrap justify-center gap-x-3 gap-y-2">
            {pieData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-300 glass-button px-3 py-1.5 rounded-xl">
                <span className="w-2.5 h-2.5 rounded-full shadow-xs" style={{ backgroundColor: entry.color }}></span>
                <span>{entry.name}</span>
                <span className="font-mono-numbers text-slate-500 dark:text-zinc-400 ml-1">{formatCurrency(entry.value)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 6 Months Bar Chart */}
        <div className="glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl glass-button flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-sm">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-zinc-100">Evolução de Faturas (6 Meses)</h3>
            </div>
          </div>

          <div className="flex-1 min-h-70">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.95}/>
                    <stop offset="100%" stopColor="#818cf8" stopOpacity={0.4}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.2)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 700 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 700 }}
                  tickFormatter={(val) => `R$${val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}`}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  content={<CustomTooltip />} 
                />
                <Bar dataKey="Despesas" name="Faturas" fill="url(#colorExpense)" radius={[8, 8, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
