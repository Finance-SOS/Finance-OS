import React, { useMemo, useState } from 'react';
import { Transaction } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { isIncomeDue } from '../../lib/dateUtils';
import { Folder, Pencil, Trash2, Check, X, ArrowRight } from 'lucide-react';

interface FoldersSummaryCardProps {
  transactions: Transaction[];
  onFilterByFolder?: (folderName: string) => void;
  onRenameFolder?: (oldName: string, newName: string) => void;
  onDeleteFolder?: (name: string) => void;
}

export const FoldersSummaryCard: React.FC<FoldersSummaryCardProps> = ({
  transactions,
  onFilterByFolder,
  onRenameFolder,
  onDeleteFolder,
}) => {
  const [renamingFolder, setRenamingFolder] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [confirmDeleteFolder, setConfirmDeleteFolder] = useState<string | null>(null);

  const folderStats = useMemo(() => {
    const map = new Map<string, { name: string; expense: number; income: number; expenseCount: number; incomeCount: number }>();

    transactions.forEach((tx) => {
      const grp = (tx.group || '').trim();
      if (!grp) return;

      const entry = map.get(grp) || { name: grp, expense: 0, income: 0, expenseCount: 0, incomeCount: 0 };
      if (tx.type === 'income') {
        if (isIncomeDue(tx)) entry.income += tx.amount || 0;
        entry.incomeCount += 1;
      } else {
        entry.expense += tx.amount || 0;
        entry.expenseCount += 1;
      }
      map.set(grp, entry);
    });

    return Array.from(map.values()).sort((a, b) => (b.expense + b.income) - (a.expense + a.income));
  }, [transactions]);

  if (folderStats.length === 0) return null;

  const commitRename = (oldName: string) => {
    const clean = renameInput.trim();
    if (clean && clean !== oldName) {
      onRenameFolder?.(oldName, clean);
    }
    setRenamingFolder(null);
    setRenameInput('');
  };

  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl sm:rounded-2xl p-4 sm:p-6 shadow-2xs">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-[#20232b]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center border border-violet-500/20">
            <Folder className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Resumo por Pasta / Projeto
            </h3>
            <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
              Faturas e receitas agrupadas em pastas — renomeie, exclua ou filtre com 1 clique
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
          {folderStats.length} {folderStats.length === 1 ? 'pasta' : 'pastas'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-4">
        {folderStats.map((folder) => {
          const isRenaming = renamingFolder === folder.name;
          const totalItems = folder.expenseCount + folder.incomeCount;

          return (
            <div
              key={folder.name}
              className="p-4 rounded-2xl bg-zinc-50/80 dark:bg-[#0e1118] border border-zinc-200/80 dark:border-[#232631] flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                {isRenaming ? (
                  <div className="flex items-center gap-1.5 flex-1">
                    <input
                      type="text"
                      autoFocus
                      value={renameInput}
                      onChange={(e) => setRenameInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(folder.name);
                        if (e.key === 'Escape') setRenamingFolder(null);
                      }}
                      className="flex-1 min-w-0 bg-white dark:bg-[#181b21] border border-violet-500/50 rounded-lg px-2 py-1 text-xs font-bold text-zinc-900 dark:text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(folder.name)}
                      className="p-1 rounded-lg bg-emerald-600 text-white cursor-pointer"
                      title="Salvar novo nome"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingFolder(null)}
                      className="p-1 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
                      title="Cancelar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      <Folder className="w-4 h-4 text-violet-500 shrink-0" />
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {folder.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {onRenameFolder && (
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingFolder(folder.name);
                            setRenameInput(folder.name);
                          }}
                          className="p-1 rounded-lg text-zinc-400 hover:text-indigo-600 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                          title="Renomear pasta"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteFolder && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteFolder(folder.name)}
                          aria-label={`Excluir pasta ${folder.name}`}
                          className="p-1 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Excluir pasta e desvincular itens"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-1 text-xs">
                {folder.expenseCount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500 dark:text-zinc-400 font-semibold">
                      Faturas ({folder.expenseCount})
                    </span>
                    <span className="font-mono-numbers font-bold text-rose-600 dark:text-rose-400">
                      -{formatCurrency(folder.expense)}
                    </span>
                  </div>
                )}
                {folder.incomeCount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500 dark:text-zinc-400 font-semibold">
                      Receitas ({folder.incomeCount})
                    </span>
                    <span className="font-mono-numbers font-bold text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(folder.income)}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-zinc-200/70 dark:border-[#1e212b] flex items-center justify-between text-[11px]">
                <span className="font-bold text-zinc-400 dark:text-zinc-500">
                  {totalItems} {totalItems === 1 ? 'lançamento' : 'lançamentos'}
                </span>
                {onFilterByFolder && folder.expenseCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onFilterByFolder(folder.name)}
                    className="inline-flex items-center gap-1 font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                  >
                    <span>Ver faturas</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {confirmDeleteFolder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="folder-delete-title"
          onClick={() => setConfirmDeleteFolder(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4"
          >
            <h4 id="folder-delete-title" className="text-sm font-semibold text-zinc-900 dark:text-white">
              Excluir pasta "{confirmDeleteFolder}"?
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Os lançamentos vinculados não serão apagados, apenas desvinculados desta pasta.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteFolder(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-[#1c2028] text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmDeleteFolder;
                  setConfirmDeleteFolder(null);
                  onDeleteFolder?.(target);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Excluir pasta
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
