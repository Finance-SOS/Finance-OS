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
  totalExpense = 0,
}) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#12303a] text-white px-3.5 py-2.5 rounded-2xl shadow-xl border border-white/15 text-xs min-w-40 transition-all z-50">
        {label && (
          <p className="font-semibold text-white/65 mb-1.5 uppercase tracking-wider text-[10px]">
            {label}
          </p>
        )}
        <div className="flex flex-col gap-1.5">
          {payload.map((p, i) => {
            const isIncome = p.dataKey === 'Receitas' || p.name === 'Receitas';
            const itemColor = p.payload?.color || p.color || (isIncome ? '#2dd4bf' : '#a78bfa');
            const numericValue = typeof p.value === 'number' ? p.value : Number(p.value ?? 0);

            let pctString = '';
            if (p.payload?.percent !== undefined) {
              pctString = ` (${(p.payload.percent * 100).toFixed(1)}%)`;
            } else if (totalExpense > 0 && !isIncome && Number.isFinite(numericValue)) {
              const calcPct = (numericValue / totalExpense) * 100;
              if (calcPct > 0) pctString = ` (${calcPct.toFixed(1)}%)`;
            }

            return (
              <div key={i} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: itemColor }}
                  />
                  <span className="font-medium text-white/90 truncate">{p.name}</span>
                </div>
                <span className="font-semibold font-mono-numbers text-white shrink-0">
                  {formatCurrency(numericValue)}
                  {pctString && <span className="text-white/65 font-normal">{pctString}</span>}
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
