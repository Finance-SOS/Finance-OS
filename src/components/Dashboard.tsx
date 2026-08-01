import React, { useMemo } from 'react';
import { Transaction } from '../types';
import { formatCurrency } from '../lib/utils';
import { getCategories } from '../lib/settings';
import { WalletIcon, TrendingDownIcon, TrendingUpIcon, ArrowDownToLine, ArrowUpFromLine, PieChart as PieIcon, BarChart3 } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface DashboardProps {
  transactions: Transaction[];
  filteredTransactions: Transaction[];
  currentMonthIncome: number;
  currentMonthExpense: number;
  currentMonthBalance: number;
  previousMonthsAverageExpense: number;
  selectedMonth: number;
  selectedYear: number;
}

const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function Dashboard({ 
  transactions, 
  filteredTransactions, 
  currentMonthIncome, 
  currentMonthExpense,
  currentMonthBalance,
  previousMonthsAverageExpense,
  selectedMonth,
  selectedYear
}: DashboardProps) {

  const diffPercentage = previousMonthsAverageExpense > 0 
    ? ((currentMonthExpense - previousMonthsAverageExpense) / previousMonthsAverageExpense) * 100 
    : 0;
  const isHigherThanAverage = currentMonthExpense > previousMonthsAverageExpense;

  const customCats = useMemo(() => getCategories(), []);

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
      let totalIncome = 0;
      transactions.forEach(tx => {
        if (tx.recurrence) return;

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

          if (tx.type === 'income') totalIncome += amt;
          else totalExpense += amt;
        }
      });
      data.push({ name: `${months[m]}/${y.toString().slice(-2)}`, Receitas: totalIncome, Despesas: totalExpense });
    }
    return data;
  }, [transactions, selectedMonth, selectedYear]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl p-4 rounded-2xl shadow-xl border border-slate-200/80 dark:border-zinc-800/80 text-xs min-w-[170px] animate-in fade-in zoom-in-95 duration-150">
          <p className="font-bold text-slate-400 dark:text-zinc-500 mb-2.5 uppercase tracking-wider">{label}</p>
          <div className="flex flex-col gap-2">
            {payload.map((p: any, i: number) => {
              const isIncome = p.dataKey === 'Receitas';
              const dotColor = isIncome ? 'bg-emerald-500' : p.dataKey === 'Despesas' ? 'bg-rose-500' : 'bg-indigo-500';
              const textColor = isIncome ? 'text-emerald-600 dark:text-emerald-400' : p.dataKey === 'Despesas' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-zinc-200';
              
              return (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${dotColor}`} style={p.dataKey !== 'Receitas' && p.dataKey !== 'Despesas' ? { backgroundColor: p.payload.color || p.fill } : {}} />
                    <span className="font-semibold text-slate-600 dark:text-zinc-400">{p.name}</span>
                  </div>
                  <span className={`font-bold font-mono-numbers ${textColor}`}>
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Balance Card */}
        <div className="glass-card p-6 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-violet-500"></div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Saldo Liquido</p>
              <h3 className={`text-3xl font-extrabold tracking-tight font-mono-numbers mt-1.5 ${currentMonthBalance >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'}`}>
                {formatCurrency(currentMonthBalance)}
              </h3>
            </div>
            <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center border border-indigo-100 dark:border-indigo-500/20 shadow-sm group-hover:scale-105 transition-transform">
              <WalletIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-2 pt-3 border-t border-slate-100 dark:border-zinc-800/60">
            <span>Receitas - Despesas do período</span>
          </div>
        </div>

        {/* Income Card */}
        <div className="glass-card p-6 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500"></div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Total Entradas</p>
              <h3 className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight font-mono-numbers mt-1.5">
                {formatCurrency(currentMonthIncome)}
              </h3>
            </div>
            <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center border border-emerald-100 dark:border-emerald-500/20 shadow-sm group-hover:scale-105 transition-transform">
              <ArrowDownToLine className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-2 pt-3 border-t border-slate-100 dark:border-zinc-800/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Fluxo positivo de faturamento</span>
          </div>
        </div>

        {/* Expense Card */}
        <div className="glass-card p-6 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 to-pink-500"></div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Total Saídas</p>
                <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isHigherThanAverage 
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400' 
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                }`} title="Comparado à média de despesas dos últimos 3 meses">
                  {isHigherThanAverage ? <TrendingUpIcon className="w-3 h-3" /> : <TrendingDownIcon className="w-3 h-3" />}
                  <span>{Math.abs(diffPercentage).toFixed(1)}%</span>
                </div>
              </div>
              <h3 className="text-3xl font-extrabold text-rose-600 dark:text-rose-400 tracking-tight font-mono-numbers mt-1.5">
                {formatCurrency(currentMonthExpense)}
              </h3>
            </div>
            <div className="w-11 h-11 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl flex items-center justify-center border border-rose-100 dark:border-rose-500/20 shadow-sm group-hover:scale-105 transition-transform">
              <ArrowUpFromLine className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-2 pt-3 border-t border-slate-100 dark:border-zinc-800/60">
            <span>vs. Média 3 meses: {formatCurrency(previousMonthsAverageExpense)}</span>
          </div>
        </div>

      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories Pie Chart */}
        <div className="glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <PieIcon className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">Despesas por Categoria</h3>
            </div>
          </div>
          
          {pieData.length > 0 ? (
            <div className="flex-1 min-h-[280px] flex items-center justify-center">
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
            <div className="flex-1 min-h-[280px] flex items-center justify-center text-slate-400 dark:text-zinc-500 text-sm font-medium">
              Nenhuma despesa registrada para o período selecionado.
            </div>
          )}
          
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-zinc-800/80 flex flex-wrap justify-center gap-x-4 gap-y-2">
            {pieData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-zinc-400 bg-slate-100/60 dark:bg-zinc-800/50 px-2.5 py-1 rounded-lg">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }}></span>
                <span>{entry.name}</span>
                <span className="font-mono-numbers text-slate-400 dark:text-zinc-500 ml-1">{formatCurrency(entry.value)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 6 Months Bar Chart */}
        <div className="glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <BarChart3 className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">Evolução Mensal (6 Meses)</h3>
            </div>
          </div>

          <div className="flex-1 min-h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.4}/>
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#e11d48" stopOpacity={0.4}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.15} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }}
                  tickFormatter={(val) => `R$${val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}`}
                />
                <Tooltip 
                  cursor={{ fill: '#94a3b8', opacity: 0.08 }}
                  content={<CustomTooltip />} 
                />
                <Bar dataKey="Receitas" fill="url(#colorIncome)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Despesas" fill="url(#colorExpense)" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

