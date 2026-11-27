import React from 'react';
import { Trash2 } from 'lucide-react';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  entityLabel: 'fatura' | 'receita';
  itemDescription: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  entityLabel,
  itemDescription,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;

  const capitalized = entityLabel === 'receita' ? 'Receita' : 'Fatura';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs transition-colors">
      <div className="bg-white dark:bg-[#111726] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 max-w-sm w-full relative animate-in fade-in zoom-in-95 duration-200 shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/20 mb-4">
          <Trash2 className="w-6 h-6 stroke-2" />
        </div>
        <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">Confirmar Exclusão</h3>
        <p className="text-slate-600 dark:text-zinc-300 text-xs font-medium mb-6 leading-relaxed">
          Tem certeza que deseja excluir a {entityLabel}{' '}
          <b className="text-slate-900 dark:text-white font-extrabold">{itemDescription}</b>? Esta ação não pode ser desfeita.
        </p>
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-zinc-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl cursor-pointer shadow-xs transition-all"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2.5 text-xs font-black text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-all shadow-md border-t border-white/30 cursor-pointer"
          >
            Excluir {capitalized}
          </button>
        </div>
      </div>
    </div>
  );
};
