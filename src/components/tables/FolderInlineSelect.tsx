import { useState } from 'react';
import { Check, Folder, X } from 'lucide-react';
import { CustomSelect } from '../ui/CustomSelect';
import { createFolderOnServer, getStoredFolders } from '../../lib/folders';

interface FolderInlineSelectProps {
  value: string;
  onChange: (value: string) => void;
  existingGroups: string[];
  accent?: 'indigo' | 'emerald';
  triggerClassName?: string;
}

const CREATE_NEW_VALUE = '__create_new_folder__';

export function FolderInlineSelect({
  value,
  onChange,
  existingGroups,
  accent = 'indigo',
  triggerClassName = 'h-9.5 rounded-xl',
}: FolderInlineSelectProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [draftName, setDraftName] = useState('');

  const trimmedValue = value.trim();
  const folderList = Array.from(
    new Set([
      ...existingGroups.map((g) => g.trim()).filter(Boolean),
      ...(trimmedValue ? [trimmedValue] : []),
    ])
  ).sort((a, b) => a.localeCompare(b));

  const applyDraftFolder = () => {
    const clean = draftName.trim();
    if (!clean) {
      setIsCreating(false);
      return;
    }
    onChange(clean);
    if (!getStoredFolders().includes(clean)) {
      void createFolderOnServer(clean);
    }
    setDraftName('');
    setIsCreating(false);
  };

  if (isCreating) {
    const borderFocusClass =
      accent === 'emerald' ? 'focus:border-emerald-500' : 'focus:border-indigo-600';
    const confirmBgClass =
      accent === 'emerald'
        ? 'bg-emerald-600 hover:bg-emerald-500'
        : 'bg-indigo-600 hover:bg-indigo-500';

    return (
      <div className="flex items-center gap-1.5 w-full">
        <input
          type="text"
          autoFocus
          autoCapitalize="sentences"
          autoCorrect="on"
          spellCheck
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              applyDraftFolder();
            } else if (e.key === 'Escape') {
              e.stopPropagation();
              setIsCreating(false);
            }
          }}
          placeholder="Nome da nova pasta..."
          className={`flex-1 min-w-0 h-9.5 bg-(--surface-card) border border-(--border-hairline) rounded-xl px-2.5 text-xs font-bold text-zinc-800 dark:text-white outline-none ${borderFocusClass}`}
        />
        <button
          type="button"
          onClick={applyDraftFolder}
          aria-label="Confirmar nova pasta"
          title="Usar esta pasta"
          className={`h-9.5 w-9 shrink-0 rounded-xl ${confirmBgClass} text-white flex items-center justify-center cursor-pointer transition-colors`}
        >
          <Check className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setDraftName('');
            setIsCreating(false);
          }}
          aria-label="Cancelar nova pasta"
          title="Cancelar"
          className="h-9.5 w-9 shrink-0 rounded-xl bg-(--surface-card) border border-(--border-hairline) text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <CustomSelect
      value={trimmedValue}
      onChange={(val) => {
        if (val === CREATE_NEW_VALUE) {
          setDraftName('');
          setIsCreating(true);
        } else {
          onChange(val);
        }
      }}
      icon={<Folder className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />}
      size="sm"
      className="w-full"
      triggerClassName={triggerClassName}
      options={[
        { value: '', label: 'Sem pasta', dotColor: '#94a3b8' },
        ...folderList.map((folder) => ({
          value: folder,
          label: folder,
          dotColor: accent === 'emerald' ? '#10b981' : '#f59e0b',
        })),
        { value: CREATE_NEW_VALUE, label: '+ Criar nova pasta...', dotColor: '#10b981' },
      ]}
    />
  );
}
