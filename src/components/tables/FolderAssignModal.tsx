import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Folder, FolderPlus, X } from 'lucide-react';
import { createFolderOnServer } from '../../lib/folders';

interface FolderAssignModalProps {
  isOpen: boolean;
  entityPluralLabel: 'fatura' | 'receita';
  selectedCount: number;
  existingGroups: string[];
  groupInput: string;
  onGroupInputChange: (val: string) => void;
  onClose: () => void;
  onSaveFolder: (folderName: string) => void;
  onClearFolder: () => void;
}

export const FolderAssignModal: React.FC<FolderAssignModalProps> = ({
  isOpen,
  entityPluralLabel,
  selectedCount,
  existingGroups,
  groupInput,
  onGroupInputChange,
  onClose,
  onSaveFolder,
  onClearFolder,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const placeholder =
    entityPluralLabel === 'receita'
      ? 'Ex: Salário, Freelas, Dividendos...'
      : 'Ex: Viagem Salvador, Reforma, IPVA 2026...';

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="folder-assign-title"
      onClick={onClose}
      className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs transition-colors"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 max-w-md w-full relative animate-in fade-in zoom-in-95 duration-200 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center border border-violet-500/20">
              <Folder className="w-5 h-5" />
            </div>
            <div>
              <h3 id="folder-assign-title" className="text-base font-semibold text-zinc-900 dark:text-white">
                Agrupar em Pasta
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {selectedCount} {entityPluralLabel}
                {selectedCount !== 1 ? 's' : ''} selecionada{selectedCount !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de pasta"
            className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#1f232c] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = groupInput.trim();
            if (clean) {
              createFolderOnServer(clean).catch(() => {});
            }
            onSaveFolder(clean);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="folder-assign-input" className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
              Nome da Pasta ou Grupo
            </label>
            <div className="relative">
              <Folder className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                id="folder-assign-input"
                type="text"
                autoFocus
                placeholder={placeholder}
                value={groupInput}
                onChange={(e) => onGroupInputChange(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] rounded-xl pl-10 pr-3 py-2.5 text-sm font-semibold text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 transition-all"
              />
            </div>
          </div>

          {existingGroups.length > 0 && (
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2">
                Pastas Existentes
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                {existingGroups.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => onGroupInputChange(grp)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      groupInput.trim().toLowerCase() === grp.toLowerCase()
                        ? 'bg-violet-600 text-white shadow-xs'
                        : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-[#262a35] border border-zinc-200 dark:border-[#2f333e]'
                    }`}
                  >
                    <Folder className="w-3 h-3" />
                    <span>{grp}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClearFolder}
              className="px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors cursor-pointer"
            >
              Remover de Pastas
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1f232c] rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!groupInput.trim()}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all shadow-md cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Salvar na Pasta
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
