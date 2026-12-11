import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Layers,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import type { InstallmentPayoffSummary } from '../../lib/dateUtils';
import type { PayoffInstallmentOptions } from '../../hooks/useTransactions';
import { formatCurrency, getCurrencySymbol, getLocalISODate } from '../../lib/utils';

interface PayoffDebtModalProps {
  summary: InstallmentPayoffSummary | null;
  onClose: () => void;
  onConfirm: (options: PayoffInstallmentOptions) => Promise<boolean>;
}

export const PayoffDebtModal: React.FC<PayoffDebtModalProps> = ({
  summary,
  onClose,
  onConfirm,
}) => {
  const [mode, setMode] = useState<'single' | 'all_installments'>('single');
  const [payoffDate, setPayoffDate] = useState<string>(() => getLocalISODate());
  const [payoffAmount, setPayoffAmount] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currencySymbol = getCurrencySymbol();
  const activeSeriesId = summary?.seriesId ?? null;
  const summaryRef = useRef(summary);
  summaryRef.current = summary;

  useEffect(() => {
    const current = summaryRef.current;
    if (!activeSeriesId || !current) return;
    setMode('single');
    setPayoffDate(getLocalISODate());
    setPayoffAmount(current.remainingAmount.toFixed(2));
    setErrorMsg(null);
    setIsSubmitting(false);
  }, [activeSeriesId]);

  useEffect(() => {
    if (!summary) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [summary, isSubmitting, onClose]);

  if (!summary) return null;

  const totalCount = summary.paidCount + summary.unpaidCount;
  const paidPct = totalCount > 0 ? Math.round((summary.paidCount / totalCount) * 100) : 0;
  const parsedAmount = parseFloat(payoffAmount.replace(',', '.'));
  const isValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const discount = isValidAmount
    ? Number((summary.remainingAmount - parsedAmount).toFixed(2))
    : 0;
  const discountPct =
    summary.remainingAmount > 0 && discount > 0
      ? (discount / summary.remainingAmount) * 100
      : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (mode === 'single') {
      if (!payoffDate) {
        setErrorMsg('Informe a data da quitação.');
        return;
      }
      if (!isValidAmount) {
        setErrorMsg('Informe um valor de quitação maior que zero.');
        return;
      }
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const ok = await onConfirm({
        mode,
        payoffDate,
        payoffAmount: mode === 'single' ? Number(parsedAmount.toFixed(2)) : summary.remainingAmount,
      });
      if (ok) {
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payoff-debt-modal-title"
      onClick={() => !isSubmitting && onClose()}
      className="fixed inset-0 z-999 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg my-auto rounded-3xl bg-white dark:bg-[#121e24] border border-zinc-200/90 dark:border-white/12 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-5 bg-linear-to-r from-[#123c47] via-[#156773] to-[#1d858c] text-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <BadgeCheck className="w-5 h-5 text-emerald-200" />
            </span>
            <div className="min-w-0">
              <h3 id="payoff-debt-modal-title" className="text-base font-semibold leading-tight">
                Quitar Dívida Parcelada
              </h3>
              <p className="text-xs text-white/80 truncate mt-0.5" title={summary.baseTx.description}>
                {summary.baseTx.description}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Fechar modal de quitação"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Resumo da série */}
          <div className="rounded-2xl bg-[#f4f8f9] dark:bg-white/4 border border-zinc-200/80 dark:border-white/8 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-600 dark:text-zinc-300">
                Progresso do parcelamento
              </span>
              <span className="font-mono-numbers font-semibold text-[#156773] dark:text-teal-300">
                {summary.paidCount} de {totalCount} pagas ({paidPct}%)
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-zinc-200/80 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-linear-to-r from-[#156773] to-emerald-400 transition-all duration-300"
                style={{ width: `${paidPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl bg-white dark:bg-[#16252c] border border-zinc-200/70 dark:border-white/8 p-3">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400">
                  Já pago ({summary.paidCount}x)
                </span>
                <p className="text-sm font-semibold font-mono-numbers text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatCurrency(summary.paidAmount)}
                </p>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#16252c] border border-teal-500/30 p-3">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#156773] dark:text-teal-300">
                  Restante ({summary.unpaidCount}x)
                </span>
                <p className="text-sm font-bold font-mono-numbers text-zinc-900 dark:text-white mt-0.5">
                  {formatCurrency(summary.remainingAmount)}
                </p>
              </div>
            </div>
          </div>

          {/* Escolha do modo de quitação */}
          <div className="space-y-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Como deseja quitar?
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  mode === 'single'
                    ? 'border-[#156773] dark:border-teal-400 bg-[#eef6f7] dark:bg-teal-950/45 ring-2 ring-[#156773]/20'
                    : 'border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-white/2 hover:border-teal-500/40'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-white">
                  <Sparkles className="w-3.5 h-3.5 text-[#156773] dark:text-teal-300 shrink-0" />
                  <span>Quitação única</span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Encerra as parcelas futuras, aceita desconto e lança 1 pagamento hoje.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('all_installments')}
                className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  mode === 'all_installments'
                    ? 'border-[#156773] dark:border-teal-400 bg-[#eef6f7] dark:bg-teal-950/45 ring-2 ring-[#156773]/20'
                    : 'border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-white/2 hover:border-teal-500/40'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-white">
                  <Layers className="w-3.5 h-3.5 text-[#156773] dark:text-teal-300 shrink-0" />
                  <span>Pagar todas ({summary.unpaidCount}x)</span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Mantém cada parcela em seu mês e marca todas as restantes como pagas.
                </p>
              </button>
            </div>
          </div>

          {/* Campos do modo Quitação Única */}
          {mode === 'single' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#156773] dark:text-teal-400" />
                  <span>Data da quitação</span>
                </label>
                <input
                  type="date"
                  required
                  value={payoffDate}
                  onChange={(e) => setPayoffDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-zinc-200/90 dark:border-white/12 bg-[#f6f9fa] dark:bg-white/4 text-zinc-900 dark:text-zinc-100 text-xs font-semibold outline-none focus:ring-2 focus:ring-[#156773]/25 focus:border-[#156773] dark:focus:border-teal-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 flex items-center justify-between gap-2">
                  <span>Valor final ({currencySymbol})</span>
                  <span className="text-[10px] font-normal text-zinc-400">editável p/ desconto</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={payoffAmount}
                  onChange={(e) => setPayoffAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-zinc-200/90 dark:border-white/12 bg-[#f6f9fa] dark:bg-white/4 text-zinc-900 dark:text-zinc-100 text-xs font-bold font-mono-numbers outline-none focus:ring-2 focus:ring-[#156773]/25 focus:border-[#156773] dark:focus:border-teal-400"
                />
              </div>

              {discount > 0 && (
                <div className="sm:col-span-2 px-3.5 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/90 dark:border-emerald-700/40 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    Desconto na quitação antecipada
                  </span>
                  <span className="font-bold font-mono-numbers text-emerald-700 dark:text-emerald-300 shrink-0">
                    -{formatCurrency(discount)} ({discountPct.toFixed(1)}%)
                  </span>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-2 border-t border-zinc-100 dark:border-white/8 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 h-10 rounded-full bg-zinc-100 hover:bg-zinc-200/80 dark:bg-white/6 dark:hover:bg-white/12 text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (mode === 'single' && !isValidAmount)}
              className="inline-flex items-center gap-2 px-5 h-10 rounded-full bg-[#156773] hover:bg-[#11545e] text-white text-xs font-semibold shadow-sm transition-all cursor-pointer active:scale-[0.98] disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Quitando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Quitar {mode === 'single' && isValidAmount ? formatCurrency(parsedAmount) : formatCurrency(summary.remainingAmount)}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
