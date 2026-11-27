import React from 'react';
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
  if (!isOpen) return null;

  const placeholder =
    entityPluralLabel === 'receita'
      ? 'Ex: Salário, Freelas, Dividendos...'
      : 'Ex: Viagem Salvador, Reforma, IPVA 2026...';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs transition-colors">
      <div className="bg-white dark:bg-[#111726] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 max-w-md w-full relative animate-in fade-in zoom-in-95 duration-200 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center border border-violet-500/20">
              <Folder className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Agrupar em Pasta
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {selectedCount} {entityPluralLabel}{selectedCount !== 1 ? 's' : ''} selecionada{selectedCount !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
            <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
              Nome da Pasta ou Grupo
            </label>
            <div className="relative">
              <Folder className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoFocus
                placeholder={placeholder}
                value={groupInput}
                onChange={(e) => onGroupInputChange(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-3 py-2.5 text-sm font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 transition-all"
              />
            </div>
          </div>

          {existingGroups.length > 0 && (
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-2">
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
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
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
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!groupInput.trim()}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-black text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all shadow-md cursor-pointer"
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
};
