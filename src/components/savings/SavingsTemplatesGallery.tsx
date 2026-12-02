import React from 'react';
import { PiggyBank } from 'lucide-react';
import { SAVINGS_TEMPLATES, type SavingsTemplate } from '../../lib/savingsGoals';
import { formatCurrency } from '../../lib/utils';

interface SavingsTemplatesGalleryProps {
  onSelectTemplate: (template: SavingsTemplate) => void;
}

export function SavingsTemplatesGallery({ onSelectTemplate }: SavingsTemplatesGalleryProps) {
  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200/80 dark:border-[#242730] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
          <PiggyBank className="w-7 h-7 stroke-2" />
        </div>
        <h3 className="text-xl font-bold text-zinc-900 dark:text-white tracking-tight">
          Escolha uma Pré-Tabela para Começar a Guardar!
        </h3>
        <p className="text-xs sm:text-sm font-semibold text-zinc-500 dark:text-zinc-400">
          Cada bloco representa um valor para depositar. Sempre que você guardar o dinheiro, clique no bloco correspondente para marcar e acompanhar seu progresso salvo no banco de dados.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {SAVINGS_TEMPLATES.map(tpl => (
          <div
            key={tpl.id}
            className="card-hover-fx bg-zinc-50/80 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-400/50 transition-all"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: `${tpl.color}18`,
                    color: tpl.color,
                  }}
                >
                  {tpl.badge}
                </span>
                <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 font-mono-numbers">
                  {tpl.blockCount} blocos
                </span>
              </div>

              <div>
                <h4 className="text-base font-semibold text-zinc-900 dark:text-white">
                  {tpl.title}
                </h4>
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {tpl.subtitle}
                </p>
              </div>

              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {tpl.description}
              </p>
            </div>

            <div className="pt-3 border-t border-zinc-200/70 dark:border-[#242730] flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                  Total da Meta
                </span>
                <span
                  className="text-base font-bold font-mono-numbers"
                  style={{ color: tpl.color }}
                >
                  {formatCurrency(tpl.targetAmount)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onSelectTemplate(tpl)}
                className="px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                style={{ backgroundColor: tpl.color }}
              >
                Usar Tabela
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
