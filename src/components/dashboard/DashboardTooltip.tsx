import React from 'react';
import { formatCurrency } from '../../lib/utils';

export interface TooltipPayloadItem {
  dataKey?: string | number;
  name?: string | number;
  value?: number | string;
  color?: string;
  payload?: {
    color?: string;
    percent?: number;
  };
}

export interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  totalExpense?: number;
}

export const CustomTooltip: React.FC<CustomTooltipProps> = ({ 
  active, 
  payload, 
  label, 
  totalExpense = 0 
}) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-[#13151a] p-3.5 rounded-2xl shadow-xl border border-zinc-200 dark:border-[#242730] text-xs min-w-44 transition-all z-50">
        {label && (
          <p className="font-semibold text-zinc-500 dark:text-zinc-400 mb-2 uppercase tracking-widest text-[10px]">
            {label}
          </p>
        )}
        <div className="flex flex-col gap-2">
          {payload.map((p, i) => {
            const isIncome = p.dataKey === 'Receitas' || p.name === 'Receitas';
            const itemColor = p.payload?.color || p.color || (isIncome ? '#10b981' : '#f43f5e');
            const numericValue = typeof p.value === 'number' ? p.value : Number(p.value ?? 0);
            
            // Calculate percentage if available
            let pctString = '';
            if (p.payload?.percent !== undefined) {
              pctString = ` (${(p.payload.percent * 100).toFixed(1)}%)`;
            } else if (totalExpense > 0 && !isIncome && Number.isFinite(numericValue)) {
              const calcPct = (numericValue / totalExpense) * 100;
              if (calcPct > 0) pctString = ` (${calcPct.toFixed(1)}%)`;
            }

            return (
              <div key={i} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-2.5 h-2.5 rounded-full shadow-xs shrink-0" 
                    style={{ backgroundColor: itemColor }} 
                  />
                  <span className="font-bold text-zinc-700 dark:text-zinc-200">
                    {p.name}
                  </span>
                </div>
                <span 
                  className="font-bold font-mono-numbers"
                  style={{ color: itemColor }}
                >
                  {formatCurrency(numericValue)}{pctString}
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
