import React, { useEffect } from 'react';
import { CustomCategory } from '../../lib/settings';
import { ICON_OPTIONS } from './settingsConstants';
import { Palette, X } from 'lucide-react';

interface IconPickerModalProps {
  category: CustomCategory | null;
  onClose: () => void;
  onSelectIcon: (iconName: string) => void;
}

export const IconPickerModal: React.FC<IconPickerModalProps> = ({
  category,
  onClose,
  onSelectIcon,
}) => {
  useEffect(() => {
    if (!category) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [category, onClose]);

  if (!category) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="icon-picker-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <h3 id="icon-picker-title" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Palette className="w-4 h-4 text-indigo-500" />
            <span>Escolher Ícone da Categoria</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar seletor de ícone"
            className="p-1 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto p-1">
          {ICON_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = category.icon === opt.name;

            return (
              <button
                key={opt.name}
                type="button"
                onClick={() => onSelectIcon(opt.name)}
                className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md border-indigo-400'
                    : 'bg-zinc-50 dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:border-indigo-400/50'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold truncate max-w-full">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
