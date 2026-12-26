import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, X } from 'lucide-react';
import { SAVINGS_TEMPLATES, type SavingsTemplate } from '../../lib/savingsGoals';
import { formatCurrency } from '../../lib/utils';

interface SavingsTemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: SavingsTemplate) => void;
}

export function SavingsTemplatesModal({
  isOpen,
  onClose,
  onSelectTemplate,
}: SavingsTemplatesModalProps) {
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
            className="w-full max-w-4xl bg-(--surface-card) border-t sm:border border-(--border-hairline) rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] sm:max-h-[90vh] flex flex-col pb-safe"
          >
            <div className="px-6 py-5 border-b border-zinc-200/70 dark:border-[#242730] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
                    Pré-Tabelas Prontas de Economia
                  </h3>
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    Selecione um modelo pronto para adicionar à sua conta em 1 clique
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

            <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
              {SAVINGS_TEMPLATES.map(tpl => (
                <div
                  key={tpl.id}
                  className="bg-zinc-50/80 dark:bg-[#181b21] border border-(--border-hairline) rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-400/50 transition-all"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `${tpl.color}18`,
                          color: tpl.color,
                        }}
                      >
                        {tpl.badge}
                      </span>
                      <span className="text-[11px] font-bold text-zinc-400 font-mono-numbers">
                        {tpl.blockCount} blocos • {formatCurrency(tpl.minBlock)} a {formatCurrency(tpl.maxBlock)}
                      </span>
                    </div>

                    <h4 className="text-base font-semibold text-zinc-900 dark:text-white">
                      {tpl.title}
                    </h4>
                    <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-zinc-200/70 dark:border-[#242730] flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                        Meta Final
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
                      Criar com esta Tabela
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
