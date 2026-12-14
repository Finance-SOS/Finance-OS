import { useEffect } from 'react';
import { FuturePurchase } from '../../types';

interface DeletePurchaseModalProps {
  item: FuturePurchase;
  onCancel: () => void;
  onConfirm: (id: string) => void;
}

export function DeletePurchaseModal({ item, onCancel, onConfirm }: DeletePurchaseModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fp-delete-title"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4"
      >
        <h3 id="fp-delete-title" className="text-sm font-semibold text-zinc-900 dark:text-white">
          Excluir compra planejada?
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Tem certeza que deseja remover <strong className="text-zinc-800 dark:text-zinc-200">"{item.title}"</strong> do planejamento?
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-[#1c2028] text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirm(item.id)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
          >
            Excluir
          </button>
        </div>
      </div>
    </div>
  );
}
