import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PiggyBank, Check, X, Sparkles, Calendar } from 'lucide-react';
import { SavingsBlock, SavingsGoal } from '../../types';
import {
  GOAL_COLORS,
  type CustomGenerationMode,
  type SavingsFinancialContext,
  addMonthsToLocalDate,
  formatDurationLabel,
  formatGoalMonthYear,
  generateCustomBlocks,
  getGoalStats,
  parseLocalIsoDate,
  suggestTargetDateForAmount,
  toLocalIsoDate,
} from '../../lib/savingsGoals';
import { formatCurrency, getCurrencySymbol } from '../../lib/utils';

interface SavingsGoalFormModalProps {
  isOpen: boolean;
  editingGoal: SavingsGoal | null;
  financialContext: SavingsFinancialContext;
  onClose: () => void;
  onSubmitEdit: (
    goal: SavingsGoal,
    updates: { title: string; description: string; color: string; targetDate: string }
  ) => Promise<void>;
  onSubmitCreate: (payload: {
    title: string;
    description: string;
    color: string;
    targetAmount: number;
    targetDate?: string;
    blocks: SavingsBlock[];
  }) => Promise<void>;
  showToast: (message: string, type: 'success' | 'error') => void;
}

export function SavingsGoalFormModal({
  isOpen,
  editingGoal,
  financialContext,
  onClose,
  onSubmitEdit,
  onSubmitCreate,
  showToast,
}: SavingsGoalFormModalProps) {
  const currencySymbol = getCurrencySymbol();

  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formColor, setFormColor] = useState('#10b981');
  const [formTargetDate, setFormTargetDate] = useState('');
  const [formMode, setFormMode] = useState<CustomGenerationMode>('equal');
  const [formBlockCount, setFormBlockCount] = useState('30');
  const [formTargetAmount, setFormTargetAmount] = useState('3000');
  const [formFixedAmount, setFormFixedAmount] = useState('100');
  const [formStepAmount, setFormStepAmount] = useState('5');

  useEffect(() => {
    if (!isOpen) return;
    if (editingGoal) {
      setFormTitle(editingGoal.title);
      setFormDescription(editingGoal.description || '');
      setFormColor(editingGoal.color || '#10b981');
      setFormTargetDate(editingGoal.targetDate || '');
    } else {
      setFormTitle('');
      setFormDescription('');
      setFormColor('#10b981');
      setFormTargetDate('');
      setFormMode('equal');
      setFormBlockCount('30');
      setFormTargetAmount('3000');
      setFormFixedAmount('100');
      setFormStepAmount('5');
    }
  }, [isOpen, editingGoal]);

  // Custom modal live preview
  const customPreview = useMemo(() => {
    const blocks = generateCustomBlocks({
      mode: formMode,
      blockCount: parseInt(formBlockCount, 10) || 20,
      targetAmount: parseFloat(formTargetAmount.replace(',', '.')) || 1000,
      fixedBlockAmount: parseFloat(formFixedAmount.replace(',', '.')) || 50,
      stepAmount: parseFloat(formStepAmount.replace(',', '.')) || 5,
    });
    const total = blocks.reduce((sum, b) => sum + b.amount, 0);
    const min = blocks.length > 0 ? Math.min(...blocks.map(b => b.amount)) : 0;
    const max = blocks.length > 0 ? Math.max(...blocks.map(b => b.amount)) : 0;
    return { blocks, total, min, max };
  }, [formMode, formBlockCount, formTargetAmount, formFixedAmount, formStepAmount]);

  const smartDeadlineSuggestion = useMemo(() => {
    const pendingBlocks = editingGoal
      ? (editingGoal.blocks || []).filter((b) => !b.saved)
      : customPreview.blocks;
    const amountForSuggestion = editingGoal
      ? Math.max(1, getGoalStats(editingGoal).remainingAmount)
      : customPreview.total;
    const countForSuggestion = editingGoal
      ? Math.max(1, getGoalStats(editingGoal).remainingBlocks)
      : customPreview.blocks.length;

    return suggestTargetDateForAmount({
      targetAmount: amountForSuggestion,
      blockCount: countForSuggestion,
      pendingBlocks,
      financialContext,
    });
  }, [editingGoal, customPreview.blocks, customPreview.total, financialContext]);

  const deadlineMonthlyPreview = useMemo(() => {
    const dt = parseLocalIsoDate(formTargetDate);
    if (!dt) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((dt.getTime() - today.getTime()) / 86_400_000);
    if (diffDays <= 0) return null;
    const remaining = editingGoal
      ? getGoalStats(editingGoal).remainingAmount
      : customPreview.total;
    const months = Math.max(1, diffDays / 30.4375);
    return {
      monthly: Number((remaining / months).toFixed(2)),
      months: Number(months.toFixed(1)),
    };
  }, [formTargetDate, editingGoal, customPreview.total]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      showToast('Informe um nome para a sua meta de economia.', 'error');
      return;
    }

    if (editingGoal) {
      await onSubmitEdit(editingGoal, {
        title: formTitle.trim(),
        description: formDescription.trim(),
        color: formColor,
        targetDate: formTargetDate.trim(),
      });
      return;
    }

    const { blocks, total } = customPreview;
    if (blocks.length < 2 || total <= 0) {
      showToast('Configure pelo menos 2 blocos com valor maior que zero.', 'error');
      return;
    }

    await onSubmitCreate({
      title: formTitle.trim(),
      description: formDescription.trim() || `Tabela personalizada com ${blocks.length} depósitos`,
      color: formColor,
      targetAmount: Number(total.toFixed(2)),
      targetDate: formTargetDate.trim() || undefined,
      blocks,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 24 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="w-full max-w-xl bg-(--surface-card) border-t sm:border border-(--border-hairline) rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] sm:max-h-[90vh] flex flex-col pb-safe"
          >
            <div className="px-6 py-5 border-b border-zinc-200/70 dark:border-[#242730] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm"
                  style={{ backgroundColor: formColor }}
                >
                  <PiggyBank className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                    {editingGoal ? 'Editar Meta de Economia' : 'Criar Tabela Personalizada'}
                  </h3>
                  <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                    {editingGoal
                      ? 'Altere título, descrição ou cor de destaque'
                      : 'Defina quantidade de blocos e valores para sua meta'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1f232c] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Nome da Meta
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  placeholder="Ex: Viagem de Férias, Reserva de Emergência, Notebook Novo..."
                  className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Descrição / Motivação (Opcional)
                </label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="Ex: Guardar toda semana até dezembro"
                  className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
                />
              </div>

              {/* Target Date + Smart Suggestion */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Quando deseja alcançar? (Opcional)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormTargetDate(smartDeadlineSuggestion.suggestedDate)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>
                      Sugestão inteligente ({formatGoalMonthYear(smartDeadlineSuggestion.suggestedDate)})
                    </span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="date"
                    min={toLocalIsoDate(new Date())}
                    value={formTargetDate}
                    onChange={e => setFormTargetDate(e.target.value)}
                    className="flex-1 rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
                  />
                  <div className="flex items-center gap-1.5">
                    {[
                      { label: '+3m', months: 3 },
                      { label: '+6m', months: 6 },
                      { label: '+1 ano', months: 12 },
                    ].map(preset => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setFormTargetDate(addMonthsToLocalDate(new Date(), preset.months))}
                        className="px-2.5 py-2 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-zinc-200 dark:hover:bg-[#262a35] text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                    {formTargetDate && (
                      <button
                        type="button"
                        onClick={() => setFormTargetDate('')}
                        className="p-2 rounded-xl text-zinc-400 hover:text-rose-500 cursor-pointer"
                        title="Remover prazo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {deadlineMonthlyPreview ? (
                  <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 font-mono-numbers">
                    Para alcançar nesse prazo: guarde cerca de{' '}
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(deadlineMonthlyPreview.monthly)}/mês
                    </span>{' '}
                    ({formatDurationLabel(deadlineMonthlyPreview.months)}).
                  </p>
                ) : (
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {smartDeadlineSuggestion.smartSource === 'surplus'
                      ? `Com sua folga média (${formatCurrency(financialContext.monthlySurplus)}/mês), sugerimos ~${formatCurrency(smartDeadlineSuggestion.monthlyAmount)}/mês.`
                      : `Sem prazo? Você pode definir depois ou usar a sugestão (~${formatCurrency(smartDeadlineSuggestion.monthlyAmount)}/mês).`}
                  </p>
                )}
              </div>

              {/* Color selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                  Cor da Tabela
                </label>
                <div className="flex flex-wrap gap-2">
                  {GOAL_COLORS.map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setFormColor(c.id)}
                      title={c.label}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center transition-transform cursor-pointer ${
                        formColor === c.id ? 'scale-110 ring-2 ring-offset-2 ring-zinc-900 dark:ring-white dark:ring-offset-[#111726]' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.id }}
                    >
                      {formColor === c.id && <Check className="w-4 h-4 text-white stroke-3" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Table Generation Settings (only when creating new) */}
              {!editingGoal && (
                <>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                      Formato dos Blocos
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'equal' as CustomGenerationMode, label: 'Dividir Meta', desc: 'Valor total ÷ blocos' },
                        { id: 'fixed_value' as CustomGenerationMode, label: 'Valor Fixo', desc: 'Todos iguais' },
                        { id: 'progressive' as CustomGenerationMode, label: 'Progressivo', desc: 'Cresce a cada bloco' },
                      ].map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFormMode(opt.id)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            formMode === opt.id
                              ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                              : 'bg-zinc-50 dark:bg-[#13151a] border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          <div className="text-xs font-semibold">{opt.label}</div>
                          <div className={`text-[10px] font-semibold mt-0.5 ${formMode === opt.id ? 'text-indigo-100' : 'text-zinc-400'}`}>
                            {opt.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        Quantidade de Blocos (2 a 365)
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={365}
                        required
                        value={formBlockCount}
                        onChange={e => setFormBlockCount(e.target.value)}
                        className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
                      />
                    </div>

                    {formMode === 'equal' && (
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                          Valor Total da Meta ({currencySymbol})
                        </label>
                        <input
                          type="number"
                          min={1}
                          step="any"
                          required
                          value={formTargetAmount}
                          onChange={e => setFormTargetAmount(e.target.value)}
                          className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
                        />
                      </div>
                    )}

                    {formMode === 'fixed_value' && (
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                          Valor de Cada Bloco ({currencySymbol})
                        </label>
                        <input
                          type="number"
                          min={1}
                          step="any"
                          required
                          value={formFixedAmount}
                          onChange={e => setFormFixedAmount(e.target.value)}
                          className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
                        />
                      </div>
                    )}

                    {formMode === 'progressive' && (
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                          Incremento por Bloco ({currencySymbol})
                        </label>
                        <input
                          type="number"
                          min={1}
                          step="any"
                          required
                          value={formStepAmount}
                          onChange={e => setFormStepAmount(e.target.value)}
                          className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
                        />
                      </div>
                    )}
                  </div>

                  {/* Live Preview Box */}
                  <div className="rounded-2xl p-4 bg-(--surface-subtle) border border-(--border-hairline) space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        Prévia da Tabela Gerada
                      </span>
                      <span
                        className="text-sm font-bold font-mono-numbers"
                        style={{ color: formColor }}
                      >
                        Total: {formatCurrency(customPreview.total)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {customPreview.blocks.slice(0, 8).map(b => (
                        <span
                          key={b.index}
                          className="px-2 py-1 rounded-lg bg-(--surface-card) border border-(--border-hairline) text-[10px] font-bold font-mono-numbers text-zinc-700 dark:text-zinc-200"
                        >
                          #{b.index} {formatCurrency(b.amount)}
                        </span>
                      ))}
                      {customPreview.blocks.length > 8 && (
                        <span className="px-2 py-1 text-[10px] font-bold text-zinc-400">
                          +{customPreview.blocks.length - 8} blocos...
                        </span>
                      )}
                    </div>
                  </div>
                </>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-2xl text-white text-xs font-semibold uppercase tracking-wider shadow-md hover:opacity-95 cursor-pointer"
                  style={{ backgroundColor: formColor }}
                >
                  {editingGoal ? 'Salvar Alterações' : 'Criar Tabela'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
