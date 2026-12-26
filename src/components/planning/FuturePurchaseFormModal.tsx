import React, { useState, useMemo, useEffect } from 'react';
import { ShoppingBag, CreditCard, Check, X, Layers } from 'lucide-react';
import { FuturePurchase, PurchasePriority } from '../../types';
import type { MonthlyForecastPoint } from '../../lib/futurePurchases';
import type { CustomCategory, CustomAccount } from '../../lib/settings';
import { detectCategoryFromDescription } from '../../lib/categoryDetection';
import { formatCurrency, getCurrencySymbol, getLocalISODate } from '../../lib/utils';
import { CustomSelect } from '../ui/CustomSelect';

export interface FuturePurchaseFormData {
  editingId: string | null;
  title: string;
  amount: number;
  installments: number;
  targetDate: string;
  category: string;
  account: string;
  priority: PurchasePriority;
  includeInSimulation: boolean;
  notes: string;
  link: string;
}

interface FuturePurchaseFormModalProps {
  editingItem: FuturePurchase | null;
  selectedMonth: number;
  selectedYear: number;
  categories: CustomCategory[];
  accounts: CustomAccount[];
  forecastPoints: MonthlyForecastPoint[];
  onClose: () => void;
  onSave: (data: FuturePurchaseFormData) => Promise<void>;
  showToast: (message: string, type: 'success' | 'error') => void;
}

export function FuturePurchaseFormModal({
  editingItem,
  selectedMonth,
  selectedYear,
  categories,
  accounts,
  forecastPoints,
  onClose,
  onSave,
  showToast,
}: FuturePurchaseFormModalProps) {
  const currencySymbol = getCurrencySymbol();
  const editingId = editingItem?.id ?? null;

  const [title, setTitle] = useState(() => editingItem?.title ?? '');
  const [amount, setAmount] = useState(() => (editingItem ? String(editingItem.amount) : ''));
  const [installments, setInstallments] = useState(() => String(editingItem?.installments || 1));
  const [targetDate, setTargetDate] = useState(() => {
    if (editingItem) return editingItem.targetDate;
    const nextMonth = new Date(selectedYear, selectedMonth + 1, 10);
    return getLocalISODate(nextMonth);
  });
  const [category, setCategory] = useState(() => editingItem?.category || 'outros');
  const [userSelectedCategory, setUserSelectedCategory] = useState(() => Boolean(editingItem));
  const [account, setAccount] = useState(() => editingItem?.account || 'cartao_credito');
  const [priority, setPriority] = useState<PurchasePriority>(() => editingItem?.priority || 'medium');
  const [notes, setNotes] = useState(() => editingItem?.notes || '');
  const [link, setLink] = useState(() => editingItem?.link || '');
  const [includeInSimulation] = useState(() => editingItem?.includeInSimulation ?? true);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Auto-detect category from title keywords when creating new item
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingId && !userSelectedCategory) {
      const detected = detectCategoryFromDescription(val, { categories });
      if (detected) {
        setCategory(detected);
      } else if (category !== 'outros') {
        setCategory('outros');
      }
    }
  };

  // Preview calculation inside the Form Modal (suporta edição descontando impacto anterior do próprio item)
  const formPreview = useMemo(() => {
    const numAmt = parseFloat(amount.replace(',', '.')) || 0;
    const numInst = Math.max(1, parseInt(installments, 10) || 1);
    const monthlyValue = numAmt > 0 ? numAmt / numInst : 0;

    const targetMonthKey = targetDate ? targetDate.substring(0, 7) : '';
    const matchingPoint = forecastPoints.find(p => p.monthKey === targetMonthKey);
    const existingItemImpact =
      editingId && matchingPoint
        ? matchingPoint.activePlannedItems.find(p => p.id === editingId)?.monthlyImpact ?? 0
        : 0;
    const nextItemImpact = includeInSimulation ? monthlyValue : 0;
    const projectedFreeBalance = matchingPoint
      ? Number((matchingPoint.freeBalanceAfterSimulation + existingItemImpact - nextItemImpact).toFixed(2))
      : null;

    return {
      monthlyValue,
      numInst,
      matchingPoint,
      projectedFreeBalance,
    };
  }, [amount, installments, targetDate, forecastPoints, editingId, includeInSimulation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!title.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      showToast('Preencha o nome do item e um valor válido maior que zero.', 'error');
      return;
    }

    const numericInstallments = Math.max(1, Math.min(48, parseInt(installments, 10) || 1));

    await onSave({
      editingId,
      title: title.trim(),
      amount: numericAmount,
      installments: numericInstallments,
      targetDate,
      category,
      account,
      priority,
      includeInSimulation,
      notes: notes.trim(),
      link: link.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fp-form-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-(--surface-card) border-t sm:border border-(--border-hairline) rounded-t-2xl sm:rounded-2xl max-w-lg w-full p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl space-y-4 sm:space-y-5 max-h-[92dvh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-[#242730] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 id="fp-form-title" className="text-base font-semibold text-zinc-900 dark:text-white">
                {editingId ? 'Editar Compra Planejada' : 'Planejar Nova Compra Futura'}
              </h3>
              <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Simule o impacto antes de comprar
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário"
            className="p-2 rounded-xl bg-zinc-100 dark:bg-[#1c2028] text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fp-title-input" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
              O que você planeja comprar? *
            </label>
            <input
              id="fp-title-input"
              type="text"
              required
              autoCapitalize="sentences"
              autoCorrect="on"
              spellCheck
              placeholder="Ex: Notebook, Geladeira, Viagem, Pneus..."
              value={title}
              onChange={e => handleTitleChange(e.target.value)}
              className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-4 py-2.5 text-sm font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="fp-amount-input" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                Valor Total Estimado ({currencySymbol}) *
              </label>
              <input
                id="fp-amount-input"
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0,00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-4 py-2.5 text-sm font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                Parcelamento Simulado
              </label>
              <CustomSelect
                value={installments}
                onChange={val => setInstallments(val)}
                icon={<Layers className="w-4 h-4 text-indigo-500" />}
                size="lg"
                className="w-full"
                options={[
                  { value: '1', label: 'À vista (1x)', badge: '1x' },
                  ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 24].map(n => ({
                    value: String(n),
                    label: `${n}x sem juros`,
                    badge: `${n}x`,
                  })),
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                Data / Mês Previsto *
              </label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={e => setTargetDate(e.target.value)}
                className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-sm font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                Prioridade
              </label>
              <CustomSelect
                value={priority}
                onChange={val => setPriority(val as PurchasePriority)}
                size="lg"
                className="w-full"
                options={[
                  { value: 'high', label: 'Alta Prioridade / Essencial', dotColor: '#f43f5e' },
                  { value: 'medium', label: 'Média / Importante', dotColor: '#f59e0b' },
                  { value: 'low', label: 'Baixa / Desejo', dotColor: '#10b981' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                Categoria
              </label>
              <CustomSelect
                value={category}
                onChange={val => {
                  setCategory(val);
                  setUserSelectedCategory(true);
                }}
                size="lg"
                className="w-full"
                options={categories.map(c => ({
                  value: c.id,
                  label: c.label,
                  dotColor: c.color,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                Meio de Pagamento / Conta
              </label>
              <CustomSelect
                value={account}
                onChange={val => setAccount(val)}
                icon={<CreditCard className="w-4 h-4 text-indigo-500" />}
                size="lg"
                className="w-full"
                options={accounts.map(a => ({
                  value: a.id,
                  label: a.label,
                  dotColor: a.color,
                }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                Link da Loja (Opcional)
              </label>
              <input
                type="text"
                placeholder="https://..."
                value={link}
                onChange={e => setLink(e.target.value)}
                className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5">
                Observação / Modelo
              </label>
              <input
                type="text"
                autoCapitalize="sentences"
                autoCorrect="on"
                spellCheck
                placeholder="Ex: Esperar promoção Black Friday"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Live Impact Preview Box */}
          {formPreview.monthlyValue > 0 && (
            <div className="rounded-2xl p-3.5 bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Impacto Simulado no Fluxo
                </span>
                <div className="text-sm font-semibold text-zinc-900 dark:text-white mt-0.5">
                  {formPreview.numInst}x de {formatCurrency(formPreview.monthlyValue)} / mês
                </div>
              </div>
              {formPreview.matchingPoint && formPreview.projectedFreeBalance !== null && (
                <div className="text-right">
                  <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400">
                    Saldo livre em {formPreview.matchingPoint.label}:
                  </span>
                  <div
                    className={`text-xs font-semibold ${
                      formPreview.projectedFreeBalance >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(formPreview.projectedFreeBalance)}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-100 dark:border-[#242730]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1f232c] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{editingId ? 'Salvar Alterações' : 'Adicionar ao Planejamento'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
