import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Trash2,
  Edit2,
  Clock,
  CreditCard,
  SlidersHorizontal,
  ExternalLink,
  CalendarPlus,
} from 'lucide-react';
import { FuturePurchase, PurchaseStatus } from '../../types';
import { PRIORITY_CONFIG, STATUS_CONFIG } from '../../lib/futurePurchases';
import { getCategoryLabel, getCategoryColor, getAccountLabel } from '../../lib/settings';
import { formatCurrency } from '../../lib/utils';
import { getSafeExternalUrl } from '../../lib/safeLinks';

interface FuturePurchaseCardProps {
  item: FuturePurchase;
  onToggleSimulation: (item: FuturePurchase) => void;
  onConvertPurchase: (item: FuturePurchase) => void;
  onPostponeOneMonth: (item: FuturePurchase) => void;
  onChangeStatus: (item: FuturePurchase, status: PurchaseStatus) => void;
  onEdit: (item: FuturePurchase) => void;
  onRequestDelete: (item: FuturePurchase) => void;
}

export function FuturePurchaseCard({
  item,
  onToggleSimulation,
  onConvertPurchase,
  onPostponeOneMonth,
  onChangeStatus,
  onEdit,
  onRequestDelete,
}: FuturePurchaseCardProps) {
  const prio = PRIORITY_CONFIG[item.priority || 'medium'];
  const stat = STATUS_CONFIG[item.status || 'planned'];
  const totalInst = Math.max(1, Number(item.installments) || 1);
  const monthlyAmount = item.amount / totalInst;
  const catColor = getCategoryColor(item.category);
  const catLabel = getCategoryLabel(item.category);
  const safeStoreUrl = item.link ? getSafeExternalUrl(item.link, { autoHttps: true }) : null;

  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between gap-4 ${
        item.status === 'purchased'
          ? 'bg-emerald-500/5 dark:bg-emerald-950/10 border-emerald-500/25 opacity-80'
          : item.includeInSimulation
          ? 'bg-white dark:bg-[#13151a]/60 border-zinc-200 dark:border-[#242730] shadow-2xs hover:border-indigo-500/40'
          : 'bg-zinc-50/60 dark:bg-[#13151a]/30 border-zinc-200/60 dark:border-[#242730] opacity-70'
      }`}
    >
      <div>
        {/* Top Badges & Simulation Switch */}
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-lg border ${prio.badgeClass}`}
            >
              {prio.label}
            </span>
            <span
              className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-lg border"
              style={{
                backgroundColor: `${catColor}15`,
                color: catColor,
                borderColor: `${catColor}40`,
              }}
            >
              {catLabel}
            </span>
            {item.status !== 'planned' && (
              <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-lg border ${stat.badgeClass}`}>
                {stat.label}
              </span>
            )}
          </div>

          {/* Simulation Toggle */}
          {item.status === 'planned' && (
            <button
              type="button"
              onClick={() => onToggleSimulation(item)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer ${
                item.includeInSimulation
                  ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30'
                  : 'bg-zinc-100 dark:bg-[#1c2028] text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-[#2f333e]'
              }`}
              title="Incluir ou remover esta compra do gráfico de simulação"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>{item.includeInSimulation ? 'Simulando' : 'Ignorada'}</span>
            </button>
          )}
        </div>

        {/* Title & Amount */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 className="text-base font-semibold text-zinc-900 dark:text-white truncate">
              {item.title}
            </h4>
            <div className="flex items-center gap-3 text-xs font-bold text-zinc-500 dark:text-zinc-400 mt-1 flex-wrap">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                Previsto: {item.targetDate.split('-').reverse().join('/')}
              </span>
              <span className="flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
                {getAccountLabel(item.account || 'cartao_credito')}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-lg font-bold text-zinc-900 dark:text-white">
              {formatCurrency(item.amount)}
            </div>
            <div className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
              {totalInst > 1
                ? `${totalInst}x de ${formatCurrency(monthlyAmount)}`
                : 'À vista (1x)'}
            </div>
          </div>
        </div>

        {/* Notes / Link */}
        {(item.notes || safeStoreUrl) && (
          <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-[#242730] flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            {item.notes && <p className="truncate font-medium">{item.notes}</p>}
            {safeStoreUrl && (
              <a
                href={safeStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline shrink-0"
              >
                <span>Ver Loja</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="pt-3 border-t border-zinc-100 dark:border-[#242730] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          {item.status === 'planned' && (
            <>
              <button
                type="button"
                onClick={() => onConvertPurchase(item)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs cursor-pointer transition-all"
                title="Lançar como fatura real em Faturas & Lançamentos"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Converter em Fatura</span>
              </button>

              <button
                type="button"
                onClick={() => onPostponeOneMonth(item)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-zinc-200 dark:hover:bg-[#262a35] text-zinc-700 dark:text-zinc-300 text-xs font-bold cursor-pointer transition-colors"
                title="Empurrar data prevista para o mês seguinte (+1 mês)"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-amber-500" />
                <span>+1 Mês</span>
              </button>
            </>
          )}

          {item.status !== 'planned' && (
            <button
              type="button"
              onClick={() => onChangeStatus(item, 'planned')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Voltar para Planejadas</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(item)}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-[#1f232c] transition-colors cursor-pointer"
            title="Editar compra planejada"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(item)}
            aria-label={`Excluir ${item.title}`}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-[#1f232c] transition-colors cursor-pointer"
            title="Excluir compra planejada"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
