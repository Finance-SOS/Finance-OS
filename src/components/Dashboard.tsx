import React, { useMemo } from 'react';
import { Transaction } from '../types';
import { formatCurrency } from '../lib/utils';
import { getCategories } from '../lib/settings';
import { WalletIcon, TrendingDownIcon, TrendingUpIcon, CheckCircle2, Clock, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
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
          color: found ? found.color : '#8884d8'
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
        // Skip generated clones to avoid double counting, as the original base transaction 
        // will project itself correctly to all future months in this chart calculation.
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
        <div className="bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-zinc-200/50 dark:border-zinc-700/50 text-sm min-w-[150px]">
          <p className="font-bold text-zinc-500 dark:text-zinc-400 mb-3 text-xs uppercase tracking-wider">{label}</p>
          <div className="flex flex-col gap-2">
            {payload.map((p: any, i: number) => {
              // Custom colors based on dataKey since p.fill might be a gradient URL now
              const isIncome = p.dataKey === 'Receitas';
              // For PieChart it will not be Receitas/Despesas, but categories
              const dotColor = isIncome ? 'bg-emerald-500' : p.dataKey === 'Despesas' ? 'bg-rose-500' : 'bg-indigo-500';
              const textColor = isIncome ? 'text-emerald-600 dark:text-emerald-400' : p.dataKey === 'Despesas' ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-800 dark:text-zinc-200';
              
              return (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${dotColor}`} style={p.dataKey !== 'Receitas' && p.dataKey !== 'Despesas' ? { backgroundColor: p.payload.color || p.fill } : {}} />
                    <span className="font-medium text-zinc-600 dark:text-zinc-300">{p.name}</span>
                  </div>
                  <span className={`font-bold ${textColor}`}>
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
        
        {/* Balance Card */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 flex flex-col justify-between shadow-sm transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 dark:bg-indigo-900/10 rounded-bl-full -mr-16 -mt-16 transition-colors"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center">
              <WalletIcon className="w-6 h-6" />
            </div>
          </div>
          <div className="relative z-10">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-1">Saldo do Mês</p>
            <h3 className={`text-3xl font-bold tracking-tight ${currentMonthBalance >= 0 ? 'text-zinc-800 dark:text-zinc-100' : 'text-rose-600 dark:text-rose-400'}`}>
              {formatCurrency(currentMonthBalance)}
            </h3>
          </div>
        </div>

        {/* Income Card */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 flex flex-col justify-between shadow-sm transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 dark:bg-emerald-900/10 rounded-bl-full -mr-16 -mt-16 transition-colors"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center">
              <ArrowDownToLine className="w-6 h-6" />
            </div>
          </div>
          <div className="relative z-10">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-1">Total de Entradas</p>
            <h3 className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">{formatCurrency(currentMonthIncome)}</h3>
          </div>
        </div>

        {/* Expense Card */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 flex flex-col justify-between shadow-sm transition-colors relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-50 dark:bg-rose-900/10 rounded-bl-full -mr-16 -mt-16 transition-colors"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 rounded-xl flex items-center justify-center">
              <ArrowUpFromLine className="w-6 h-6" />
            </div>
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold ${
              isHigherThanAverage 
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400' 
                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
            }`} title="Comparado à média de despesas dos últimos 3 meses">
              {isHigherThanAverage ? <TrendingUpIcon className="w-3 h-3" /> : <TrendingDownIcon className="w-3 h-3" />}
              <span>{Math.abs(diffPercentage).toFixed(1)}%</span>
            </div>
          </div>
          <div className="relative z-10">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-1">Total de Saídas</p>
            <h3 className="text-3xl font-bold text-rose-600 dark:text-rose-400 tracking-tight">{formatCurrency(currentMonthExpense)}</h3>
          </div>
        </div>

      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories Pie Chart */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm flex flex-col">
          <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-100 mb-6">Despesas por Categoria</h3>
          {pieData.length > 0 ? (
            <div className="flex-1 min-h-[300px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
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
            <div className="flex-1 flex items-center justify-center text-zinc-400">Nenhuma despesa no mês.</div>
          )}
          
          <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2">
            {pieData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></span>
                {entry.name}
              </div>
            ))}
          </div>
        </div>

        {/* 6 Months Bar Chart */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm flex flex-col">
          <h3 className="text-lg font-bold text-zinc-800 dark:text-zinc-100 mb-6">Evolução (6 Meses)</h3>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.2}/>
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.2}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#52525b" opacity={0.15} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#71717a', fontWeight: 500 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#71717a', fontWeight: 500 }}
                  tickFormatter={(val) => `R$ ${val}`}
                />
                <Tooltip 
                  cursor={{ fill: '#71717a', opacity: 0.05 }}
                  content={<CustomTooltip />} 
                />
                <Bar dataKey="Receitas" fill="url(#colorIncome)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Despesas" fill="url(#colorExpense)" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
