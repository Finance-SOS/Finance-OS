import React, { useState } from 'react';
import { CustomCategory, exportCategoriesToDatabase } from '../../../lib/settings';
import { ICON_OPTIONS } from '../settingsConstants';
import { Layers, Search, X, PlusIcon, Palette, Trash2, CircleEllipsis, Database, Check, Loader2 } from 'lucide-react';

interface CategoriasTabProps {
  categories: CustomCategory[];
  filteredCategories: CustomCategory[];
  search: string;
  onSearchChange: (search: string) => void;
  onAddCategory: () => void;
  onRemoveCategory: (id: string) => void;
  onUpdateCategory: (id: string, field: keyof CustomCategory, value: string) => void;
  onOpenColorPicker: (id: string) => void;
  onOpenIconPicker: (id: string) => void;
}

export const CategoriasTab: React.FC<CategoriasTabProps> = ({
  categories,
  filteredCategories,
  search,
  onSearchChange,
  onAddCategory,
  onRemoveCategory,
  onUpdateCategory,
  onOpenColorPicker,
  onOpenIconPicker,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const handleExportToDB = async () => {
    setIsExporting(true);
    setExportFeedback(null);
    try {
      const res = await exportCategoriesToDatabase(categories);
      if (res.success) {
        setExportFeedback(`${res.count || categories.length} salvas no banco`);
      } else {
        setExportFeedback(res.message || 'Falha ao exportar');
      }
    } catch {
      setExportFeedback('Erro na exportação');
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportFeedback(null), 4000);
    }
  };
  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 animate-in fade-in">
      
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/50 dark:border-white/10">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-500" />
            <span>Categorias de Lançamento</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-mono">
              {categories.length}
            </span>
          </h2>
          <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            Personalize títulos, ícones e cores através de paleta visual (sem RGB)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="Buscar categoria..."
              className="pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-700 rounded-xl outline-none font-bold text-slate-800 dark:text-zinc-100 w-40 sm:w-48 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button 
            type="button"
            onClick={handleExportToDB}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs disabled:opacity-60"
            title="Exportar todas as categorias para a tabela no MongoDB Atlas"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
            ) : exportFeedback ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Database className="w-3.5 h-3.5 text-indigo-500" />
            )}
            <span>{exportFeedback ? exportFeedback : 'Exportar p/ Banco'}</span>
          </button>

          <button 
            type="button"
            onClick={onAddCategory} 
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md"
          >
            <PlusIcon className="w-4 h-4 stroke-[2.5]" />
            <span>Nova</span>
          </button>
        </div>
      </div>

      {/* Categorias Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-125 overflow-y-auto pr-1">
        {filteredCategories.map(cat => {
          const SelectedIcon = ICON_OPTIONS.find(opt => opt.name === (cat.icon || 'CircleEllipsis'))?.icon || CircleEllipsis;

          return (
            <div 
              key={cat.id} 
              className="bg-slate-50 dark:bg-[#0d1424] p-3.5 rounded-2xl flex items-center gap-3 border border-slate-200 dark:border-slate-800 hover:border-indigo-400/40 transition-all shadow-xs"
            >
              {/* Visual Color Picker Button (Sem RGB) */}
              <button
                type="button"
                onClick={() => onOpenColorPicker(cat.id)}
                style={{ backgroundColor: cat.color }}
                className="w-10 h-10 rounded-xl cursor-pointer border-2 border-white dark:border-slate-700 shadow-sm flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-all group relative"
                title={`Cor atual: ${cat.color} - Clique para abrir a paleta de cores`}
              >
                <Palette className="w-4 h-4 text-white drop-shadow-sm opacity-80 group-hover:opacity-100 transition-opacity" />
              </button>

              {/* Icon Button */}
              <button
                type="button"
                onClick={() => onOpenIconPicker(cat.id)}
                style={{ color: cat.color }}
                className="flex items-center justify-center w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0 transition-transform active:scale-95 shadow-xs"
                title="Escolher Ícone"
              >
                <SelectedIcon className="w-5 h-5 stroke-[2.2]" />
              </button>

              {/* Category Label Input */}
              <input 
                type="text" 
                value={cat.label}
                onChange={e => onUpdateCategory(cat.id, 'label', e.target.value)}
                placeholder="Nome da Categoria"
                className="flex-1 min-w-0 bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-black text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
              />

              {/* Delete Button */}
              <button 
                type="button"
                onClick={() => onRemoveCategory(cat.id)} 
                className="p-2 text-slate-400 hover:text-rose-500 transition-colors shrink-0 cursor-pointer rounded-xl hover:bg-rose-500/10"
                title="Excluir Categoria"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}

        {filteredCategories.length === 0 && (
          <div className="col-span-full py-12 text-center text-xs font-bold text-slate-500 dark:text-zinc-400">
            Nenhuma categoria encontrada para "{search}".
          </div>
        )}
      </div>
    </div>
  );
};
