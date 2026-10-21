import React from 'react';
import { formatCurrency } from '../../lib/utils';
import { CustomTooltip } from './DashboardTooltip';
import { PieChart as PieIcon, BarChart3, CircleEllipsis } from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from 'recharts';

export interface PieChartEntry {
  id: string;
  name: string;
  value: number;
  color: string;
}

export interface BarChartEntry {
  name: string;
  Faturas: number;
  Receitas: number;
}

interface DashboardChartsProps {
  pieData: PieChartEntry[];
  barData: BarChartEntry[];
  currentMonthExpense: number;
  previousMonthsAverageExpense: number;
  onNavigateToCategory?: (category: string) => void;
}

export const DashboardCharts: React.FC<DashboardChartsProps> = ({
  pieData,
  barData,
  currentMonthExpense,
  previousMonthsAverageExpense,
  onNavigateToCategory,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Categories Donut Chart with Center Total */}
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
                  onClick={(entry: any) => onNavigateToCategory?.(entry?.id || entry?.name)}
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

        {/* Category Chips Bar */}
        <div className="pt-4 border-t border-slate-200/60 dark:border-white/10 flex flex-wrap gap-2">
          {pieData.map((entry, index) => {
            const pct = currentMonthExpense > 0 ? ((entry.value / currentMonthExpense) * 100).toFixed(0) : '0';
            return (
              <button 
                key={index}
                type="button"
                onClick={() => onNavigateToCategory?.(entry.id || entry.name)}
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

      {/* 6-Month Dual Bar Chart: Receitas x Faturas */}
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
  );
};
