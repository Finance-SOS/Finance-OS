import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2 } from 'lucide-react';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  entityLabel: 'fatura' | 'receita';
  itemDescription: string;
  count?: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  entityLabel,
  itemDescription,
  count,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const isBulk = typeof count === 'number' && count > 1;
  const capitalized =
    entityLabel === 'receita' ? (isBulk ? 'Receitas' : 'Receita') : isBulk ? 'Faturas' : 'Fatura';
  const pluralLabel = entityLabel === 'receita' ? 'receitas' : 'faturas';
  const resolvedDescription = itemDescription.trim() || `${entityLabel} selecionada`;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
      onClick={onCancel}
      className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs transition-colors"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 max-w-sm w-full relative animate-in fade-in zoom-in-95 duration-200 shadow-2xl"
      >
        <div className="w-11 h-11 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/20 mb-4">
          <Trash2 className="w-5 h-5 stroke-2" />
        </div>
        <h3 id="delete-confirm-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
          Confirmar exclusão
        </h3>
        <p className="text-zinc-600 dark:text-zinc-400 text-xs font-normal mb-6 leading-relaxed">
          {isBulk ? (
            <>
              Tem certeza que deseja excluir{' '}
              <b className="text-zinc-900 dark:text-zinc-100 font-semibold">
                {count} {pluralLabel}
              </b>{' '}
              selecionadas? Esta ação não pode ser desfeita.
            </>
          ) : (
            <>
              Tem certeza que deseja excluir a {entityLabel}{' '}
              <b className="text-zinc-900 dark:text-zinc-100 font-semibold">{resolvedDescription}</b>? Esta ação não pode ser desfeita.
            </>
          )}
        </p>
        <div className="flex gap-2.5 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#1a1d24] border border-zinc-200 dark:border-[#2a2e38] hover:bg-zinc-50 dark:hover:bg-[#222630] rounded-lg cursor-pointer transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer"
          >
            Excluir {capitalized}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
