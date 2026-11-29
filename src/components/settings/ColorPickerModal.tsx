import React, { useState, useEffect } from 'react';
import { CustomCategory } from '../../lib/settings';
import { COLOR_PALETTE_GROUPS, ICON_OPTIONS } from './settingsConstants';
import { Palette, X, Check, CircleEllipsis } from 'lucide-react';

interface ColorPickerModalProps {
  category: CustomCategory | null;
  onClose: () => void;
  onSelectColor: (color: string) => void;
}

export const ColorPickerModal: React.FC<ColorPickerModalProps> = ({
  category,
  onClose,
  onSelectColor,
}) => {
  const [hexDraft, setHexDraft] = useState(() => (category?.color || '#6366f1').replace('#', ''));

  useEffect(() => {
    if (category) {
      setHexDraft(category.color.replace('#', ''));
    }
  }, [category?.id, category?.color]);

  useEffect(() => {
    if (!category) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [category, onClose]);

  if (!category) return null;

  const SelectedIcon =
    ICON_OPTIONS.find((opt) => opt.name === (category.icon || 'CircleEllipsis'))?.icon || CircleEllipsis;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="color-picker-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl space-y-4 animate-in zoom-in-95 max-h-[88dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <Palette className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 id="color-picker-title" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Paleta de Cores da Categoria
              </h3>
              <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                Selecione uma cor para "{category.label}"
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar seletor de cores"
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1f232c] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview Card & Direct Hex Input */}
        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0 transition-colors"
              style={{ backgroundColor: category.color }}
            >
              <SelectedIcon className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {category.label || 'Categoria'}
              </div>
              <div className="text-[11px] font-mono font-bold text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5">
                <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ backgroundColor: category.color }} />
                <span>{category.color.toUpperCase()}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-white dark:bg-[#1c2028] border border-zinc-300 dark:border-[#2f333e] rounded-xl px-2.5 py-1.5 shadow-xs shrink-0">
            <span className="text-xs font-mono font-bold text-zinc-400">#</span>
            <input
              type="text"
              maxLength={6}
              aria-label="Código hexadecimal da cor"
              value={hexDraft}
              onChange={(e) => {
                const hex = e.target.value.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6);
                setHexDraft(hex);
                if (hex.length === 3 || hex.length === 6) {
                  onSelectColor(`#${hex}`);
                }
              }}
              onBlur={() => {
                if (hexDraft.length !== 3 && hexDraft.length !== 6) {
                  setHexDraft(category.color.replace('#', ''));
                }
              }}
              placeholder="6366f1"
              className="w-16 text-xs font-mono font-bold uppercase text-zinc-800 dark:text-zinc-100 outline-none bg-transparent"
              title="Código Hexadecimal da cor"
            />
          </div>
        </div>

        {/* Categorized Color Palettes */}
        <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1">
          {COLOR_PALETTE_GROUPS.map((group) => (
            <div key={group.group} className="space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                {group.group}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {group.colors.map((col) => {
                  const isSelected = category.color.toLowerCase() === col.hex.toLowerCase();
                  return (
                    <button
                      key={col.hex}
                      type="button"
                      onClick={() => {
                        setHexDraft(col.hex.replace('#', ''));
                        onSelectColor(col.hex);
                      }}
                      className={`flex items-center gap-1.5 p-2 rounded-xl transition-all cursor-pointer border text-left ${
                        isSelected
                          ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 shadow-xs ring-1 ring-indigo-500'
                          : 'bg-white dark:bg-zinc-800/60 border-zinc-200 dark:border-[#2f333e] hover:border-zinc-300 dark:hover:border-zinc-600'
                      }`}
                    >
                      <div
                        className="w-5 h-5 rounded-lg shrink-0 flex items-center justify-center text-white shadow-xs"
                        style={{ backgroundColor: col.hex }}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-3" />}
                      </div>
                      <span className="text-[10px] font-bold text-zinc-700 dark:text-zinc-200 truncate">
                        {col.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 flex justify-end gap-2 border-t border-zinc-200/50 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all shadow-md cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
