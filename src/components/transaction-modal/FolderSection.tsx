import { Check, Folder, FolderPlus, X } from 'lucide-react';
import { CustomSelect } from '../ui/CustomSelect';

interface FolderSectionProps {
  group: string;
  onGroupChange: (group: string) => void;
  availableFolders: string[];
  isCreatingNewFolder: boolean;
  onIsCreatingNewFolderChange: (creating: boolean) => void;
  newFolderName: string;
  onNewFolderNameChange: (name: string) => void;
}

export function FolderSection({
  group,
  onGroupChange,
  availableFolders,
  isCreatingNewFolder,
  onIsCreatingNewFolderChange,
  newFolderName,
  onNewFolderNameChange,
}: FolderSectionProps) {
  const applyNewFolder = () => {
    if (newFolderName.trim()) {
      onGroupChange(newFolderName.trim());
      onIsCreatingNewFolderChange(false);
    }
  };

  return (
    <div className="bg-zinc-50/80 dark:bg-[#181b21]/80 border border-(--border-hairline) rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-widest flex items-center gap-1.5">
          <Folder className="w-3.5 h-3.5 text-indigo-500" />
          <span>Colocar em uma Pasta (Opcional)</span>
        </label>
        {group && (
          <button
            type="button"
            onClick={() => onGroupChange('')}
            className="text-[11px] font-bold text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
          >
            Remover da pasta
          </button>
        )}
      </div>

      {!isCreatingNewFolder ? (
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <CustomSelect
              value={group}
              onChange={(val) => {
                if (val === '__create_new__') {
                  onIsCreatingNewFolderChange(true);
                  onNewFolderNameChange('');
                } else {
                  onGroupChange(val);
                }
              }}
              icon={<Folder className="w-4 h-4 text-indigo-500" />}
              placeholder="Selecione uma pasta existente..."
              className="w-full"
              options={[
                { value: '', label: 'Sem pasta (Nenhum grupo)', dotColor: '#94a3b8' },
                ...availableFolders.map((f) => ({
                  value: f,
                  label: f,
                  dotColor: '#6366f1',
                })),
                { value: '__create_new__', label: '+ Criar nova pasta...', dotColor: '#10b981' },
              ]}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onIsCreatingNewFolderChange(true);
              onNewFolderNameChange('');
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Nova Pasta</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Folder className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-500 pointer-events-none" />
            <input
              type="text"
              autoFocus
              autoCapitalize="sentences"
              autoCorrect="on"
              spellCheck
              placeholder="Nome da pasta (ex: Viagem Salvador, Reforma, IPVA...)"
              value={newFolderName}
              onChange={(e) => onNewFolderNameChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  applyNewFolder();
                } else if (e.key === 'Escape') {
                  e.stopPropagation();
                  onIsCreatingNewFolderChange(false);
                }
              }}
              className="w-full bg-white dark:bg-[#181b21] border border-indigo-500/50 rounded-2xl pl-10 pr-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/25 shadow-xs"
            />
          </div>
          <button
            type="button"
            onClick={applyNewFolder}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Usar</span>
          </button>
          <button
            type="button"
            onClick={() => onIsCreatingNewFolderChange(false)}
            className="px-3 py-2 rounded-xl bg-zinc-200 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300 text-xs font-bold cursor-pointer hover:bg-zinc-300 dark:hover:bg-[#262a35]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick chips of available folders */}
      {availableFolders.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mr-1">
            Pastas:
          </span>
          {availableFolders.map((f) => {
            const isSelected = group === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => onGroupChange(isSelected ? '' : f)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                    : 'bg-white dark:bg-zinc-800/80 border-(--border-hairline) text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 dark:hover:border-indigo-500/60'
                }`}
              >
                <Folder className={`w-3 h-3 ${isSelected ? 'text-white' : 'text-indigo-500'}`} />
                <span>{f}</span>
                {isSelected && <Check className="w-3 h-3 ml-0.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
