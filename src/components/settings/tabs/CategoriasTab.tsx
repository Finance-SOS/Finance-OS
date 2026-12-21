import React, { useState } from "react";
import { CustomCategory } from "../../../lib/settings";
import { sanitizeCategoryKeywords } from "../../../lib/settings/storage";
import { ICON_OPTIONS } from "../settingsConstants";
import {
  Layers,
  Search,
  X,
  PlusIcon,
  Palette,
  Trash2,
  CircleEllipsis,
  Sparkles,
  ChevronDown,
} from "lucide-react";

const MAX_KEYWORDS_PER_CATEGORY = 50;

interface CategoriasTabProps {
  categories: CustomCategory[];
  filteredCategories: CustomCategory[];
  search: string;
  onSearchChange: (search: string) => void;
  onAddCategory: () => void;
  onRemoveCategory: (id: string) => void;
  onUpdateCategory: (
    id: string,
    field: keyof CustomCategory,
    value: string,
  ) => void;
  onUpdateCategoryKeywords: (id: string, keywords: string[]) => void;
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
  onUpdateCategoryKeywords,
  onOpenColorPicker,
  onOpenIconPicker,
}) => {
  const [expandedKeywordIds, setExpandedKeywordIds] = useState<
    Record<string, boolean>
  >({});
  const [keywordDrafts, setKeywordDrafts] = useState<Record<string, string>>(
    {},
  );

  const toggleKeywordsPanel = (catId: string) => {
    setExpandedKeywordIds((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  const appendKeywords = (cat: CustomCategory, rawTokens: string[]) => {
    const existing = cat.keywords || [];
    const merged = sanitizeCategoryKeywords([...existing, ...rawTokens]);
    if (
      merged.length !== existing.length ||
      merged.some((kw, idx) => kw !== existing[idx])
    ) {
      onUpdateCategoryKeywords(cat.id, merged);
    }
  };

  const handleDraftChange = (cat: CustomCategory, value: string) => {
    if (value.includes(",")) {
      const parts = value.split(",");
      const trailing = parts.pop() ?? "";
      appendKeywords(cat, parts);
      setKeywordDrafts((prev) => ({ ...prev, [cat.id]: trailing.trimStart() }));
      return;
    }
    setKeywordDrafts((prev) => ({ ...prev, [cat.id]: value }));
  };

  const commitDraft = (cat: CustomCategory) => {
    const draft = keywordDrafts[cat.id] || "";
    if (!draft.trim()) return;
    appendKeywords(cat, draft.split(","));
    setKeywordDrafts((prev) => ({ ...prev, [cat.id]: "" }));
  };

  const handleDraftKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    cat: CustomCategory,
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitDraft(cat);
    }
  };

  const handleRemoveKeyword = (
    cat: CustomCategory,
    keywordToRemove: string,
  ) => {
    const existing = cat.keywords || [];
    const next = existing.filter((kw) => kw !== keywordToRemove);
    onUpdateCategoryKeywords(cat.id, next);
  };

  return (
    <div className="velora-card p-5 sm:p-6 space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-(--border-hairline)">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <Layers className="w-4.5 h-4.5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <span>Categorias de Lançamento</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-(--surface-subtle) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300 font-mono-numbers font-medium">
                {categories.length}
              </span>
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Personalize títulos, ícones, cores e palavras-chave de detecção
              automática.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Search Bar */}
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar categoria..."
              className="pl-8 pr-7 py-2 text-xs bg-(--surface-subtle) border border-(--border-hairline) rounded-xl outline-none font-medium text-zinc-800 dark:text-zinc-100 w-full sm:w-48 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onAddCategory}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs shrink-0"
          >
            <PlusIcon className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Nova</span>
          </button>
        </div>
      </div>

      {/* Categorias Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-132 overflow-y-auto pr-1 items-start">
        {filteredCategories.map((cat) => {
          const SelectedIcon =
            ICON_OPTIONS.find(
              (opt) => opt.name === (cat.icon || "CircleEllipsis"),
            )?.icon || CircleEllipsis;
          const keywords = cat.keywords || [];
          const isExpanded = Boolean(expandedKeywordIds[cat.id]);
          const draftValue = keywordDrafts[cat.id] || "";
          const atLimit = keywords.length >= MAX_KEYWORDS_PER_CATEGORY;

          return (
            <div
              key={cat.id}
              className="bg-(--surface-subtle) p-3.5 rounded-2xl flex flex-col gap-2.5 border border-(--border-hairline) hover:border-(--border-strong) transition-colors"
            >
              {/* Main Row */}
              <div className="flex items-center gap-2.5">
                {/* Visual Color Picker Button */}
                <button
                  type="button"
                  onClick={() => onOpenColorPicker(cat.id)}
                  style={{ backgroundColor: cat.color }}
                  className="w-9 h-9 rounded-xl cursor-pointer border-2 border-(--surface-card) shadow-xs flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-transform group relative"
                  title={`Cor atual: ${cat.color} - Clique para abrir a paleta de cores`}
                >
                  <Palette className="w-3.5 h-3.5 text-white drop-shadow-xs opacity-80 group-hover:opacity-100 transition-opacity" />
                </button>

                {/* Icon Button */}
                <button
                  type="button"
                  onClick={() => onOpenIconPicker(cat.id)}
                  style={{ color: cat.color }}
                  className="flex items-center justify-center w-9 h-9 rounded-xl bg-(--surface-card) border border-(--border-hairline) hover:border-indigo-500/40 cursor-pointer shrink-0 transition-colors"
                  title="Escolher Ícone"
                >
                  <SelectedIcon className="w-4.5 h-4.5 stroke-2" />
                </button>

                {/* Category Label Input */}
                <input
                  type="text"
                  value={cat.label}
                  onChange={(e) =>
                    onUpdateCategory(cat.id, "label", e.target.value)
                  }
                  placeholder="Nome da Categoria"
                  className="flex-1 min-w-0 bg-(--surface-card) border border-(--border-hairline) rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />

                {/* Delete Button */}
                <button
                  type="button"
                  onClick={() => onRemoveCategory(cat.id)}
                  className="p-2 text-zinc-400 hover:text-rose-500 transition-colors shrink-0 cursor-pointer rounded-xl hover:bg-rose-500/10"
                  title="Excluir Categoria"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Compact Collapsible Keywords Toggle */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-(--border-hairline)">
                <button
                  type="button"
                  onClick={() => toggleKeywordsPanel(cat.id)}
                  aria-expanded={isExpanded}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    isExpanded || keywords.length > 0
                      ? "bg-(--surface-card) border border-(--border-hairline) text-indigo-600 dark:text-indigo-300"
                      : "text-zinc-500 dark:text-zinc-400 hover:bg-(--surface-card) hover:text-zinc-700 dark:hover:text-zinc-200"
                  }`}
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>
                    {keywords.length > 0
                      ? `Palavras-chave (${keywords.length})`
                      : "Palavras-chave"}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {!isExpanded && keywords.length > 0 && (
                  <span className="text-[10.5px] text-zinc-400 dark:text-zinc-500 truncate min-w-0">
                    {keywords.slice(0, 3).join(", ")}
                    {keywords.length > 3 ? ` +${keywords.length - 3}` : ""}
                  </span>
                )}
              </div>

              {/* Expanded Keywords Editor */}
              {isExpanded && (
                <div className="pt-2 space-y-2.5 border-t border-(--border-hairline)">
                  {keywords.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {keywords.map((kw) => (
                        <span
                          key={kw}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-(--surface-card) text-zinc-700 dark:text-zinc-200 border border-(--border-hairline) max-w-full"
                        >
                          <span className="truncate">{kw}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveKeyword(cat, kw)}
                            className="text-zinc-400 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
                            title={`Remover "${kw}"`}
                            aria-label={`Remover palavra-chave ${kw}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      Adicione palavras para detectar esta categoria
                      automaticamente ao digitar uma fatura.
                    </p>
                  )}

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={draftValue}
                      onChange={(e) => handleDraftChange(cat, e.target.value)}
                      onKeyDown={(e) => handleDraftKeyDown(e, cat)}
                      disabled={atLimit}
                      placeholder={
                        atLimit
                          ? "Limite de 50 palavras-chave atingido"
                          : "Ex: ifood, mercado, padaria"
                      }
                      className="flex-1 min-w-0 bg-(--surface-card) border border-(--border-hairline) rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-zinc-800 dark:text-zinc-100 placeholder:font-normal placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => commitDraft(cat)}
                      disabled={!draftValue.trim() || atLimit}
                      className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[11px] font-semibold transition-colors cursor-pointer shrink-0 flex items-center gap-1"
                      title="Adicionar palavra-chave"
                    >
                      <PlusIcon className="w-3.5 h-3.5" />
                      <span>Adicionar</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-zinc-400 dark:text-zinc-500">
                    <span>Pressione Enter ou separe por vírgula</span>
                    <span
                      className={
                        atLimit
                          ? "text-amber-500 font-semibold font-mono-numbers"
                          : "font-mono-numbers"
                      }
                    >
                      {keywords.length}/{MAX_KEYWORDS_PER_CATEGORY}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filteredCategories.length === 0 && (
          <div className="col-span-full py-12 text-center text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Nenhuma categoria encontrada para &ldquo;{search}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
};
