import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  StickyNote, 
  X, 
  Plus, 
  Search, 
  Pin, 
  Trash2, 
  Copy, 
  Check, 
  Sparkles, 
  Clock, 
  Palette,
  CheckCircle2
} from 'lucide-react';
import { FinancialNote, NoteColor } from '../types';
import { 
  getStoredNotes, 
  saveStoredNotes, 
  fetchNotesFromDatabase, 
  createNoteInDatabase, 
  updateNoteInDatabase, 
  deleteNoteFromDatabase,
  NOTE_COLORS 
} from '../lib/notes';

interface NotesWidgetProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function NotesWidget({ isOpen: controlledIsOpen, onClose: controlledOnClose }: NotesWidgetProps = {}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const setIsOpen = (open: boolean) => {
    if (controlledOnClose && !open) {
      controlledOnClose();
    }
    setInternalIsOpen(open);
  };

  const [notes, setNotes] = useState<FinancialNote[]>(() => getStoredNotes());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'pinned' | NoteColor>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [activeColorPickerId, setActiveColorPickerId] = useState<string | null>(null);
  const updateTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingUpdatesRef = useRef<Record<string, Partial<FinancialNote>>>({});
  const idMapRef = useRef<Record<string, string>>({});

  // Sync with storage and server on mount & session changes
  useEffect(() => {
    const syncNotes = () => {
      fetchNotesFromDatabase().then((fetched) => {
        if (Array.isArray(fetched)) {
          setNotes(fetched);
        }
      });
    };

    syncNotes();

    const handleExternalToggle = () => {
      setInternalIsOpen(prev => {
        const next = !prev;
        if (!next && controlledOnClose) {
          controlledOnClose();
        }
        return next;
      });
    };

    const handleStorageUpdate = (e: any) => {
      if (e.detail) {
        setNotes(e.detail);
      } else {
        setNotes(getStoredNotes());
      }
    };

    window.addEventListener('toggle-notes', handleExternalToggle);
    window.addEventListener('financial-notes-updated', handleStorageUpdate);
    window.addEventListener('session-updated', syncNotes);

    return () => {
      window.removeEventListener('toggle-notes', handleExternalToggle);
      window.removeEventListener('financial-notes-updated', handleStorageUpdate);
      window.removeEventListener('session-updated', syncNotes);
      Object.values(updateTimersRef.current).forEach(clearTimeout);
    };
  }, [controlledOnClose]);

  // Keyboard shortcut ESC to close
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Persist notes changes
  const saveAndSyncNotes = (updatedNotes: FinancialNote[]) => {
    setNotes(updatedNotes);
    saveStoredNotes(updatedNotes);
  };

  // Create new note
  const handleCreateNote = async () => {
    const tempId = `note-${Date.now()}`;
    const newNote: FinancialNote = {
      id: tempId,
      title: 'Nova Anotação',
      content: '',
      color: 'amber',
      pinned: true,
      category: 'Geral',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextList = [newNote, ...notes];
    saveAndSyncNotes(nextList);

    // Sync to DB in background
    createNoteInDatabase(newNote).then(saved => {
      if (saved && saved.id) {
        idMapRef.current[tempId] = saved.id;
        const queued = pendingUpdatesRef.current[tempId];
        if (queued) {
          delete pendingUpdatesRef.current[tempId];
          updateNoteInDatabase(saved.id, queued);
        }
        setNotes(prev => {
          const withRealId = prev.map(n => n.id === tempId ? { ...n, id: saved.id } : n);
          saveStoredNotes(withRealId);
          return withRealId;
        });
      }
    });
  };

  // Update note (debounced DB sync)
  const handleUpdateNote = (id: string, updates: Partial<FinancialNote>) => {
    const updated = notes.map(n => {
      if (n.id === id) {
        return {
          ...n,
          ...updates,
          updatedAt: new Date().toISOString(),
        };
      }
      return n;
    });

    saveAndSyncNotes(updated);

    const resolvedId = idMapRef.current[id] || id;
    if (resolvedId.startsWith('note-')) {
      pendingUpdatesRef.current[resolvedId] = {
        ...(pendingUpdatesRef.current[resolvedId] || {}),
        ...updates,
      };
      return;
    }

    pendingUpdatesRef.current[resolvedId] = {
      ...(pendingUpdatesRef.current[resolvedId] || {}),
      ...updates,
    };

    if (updateTimersRef.current[resolvedId]) {
      clearTimeout(updateTimersRef.current[resolvedId]);
    }
    updateTimersRef.current[resolvedId] = setTimeout(() => {
      const payload = pendingUpdatesRef.current[resolvedId];
      delete pendingUpdatesRef.current[resolvedId];
      delete updateTimersRef.current[resolvedId];
      if (payload) {
        updateNoteInDatabase(resolvedId, payload);
      }
    }, 400);
  };

  // Delete note
  const handleDeleteNote = (id: string) => {
    const resolvedId = idMapRef.current[id] || id;
    if (updateTimersRef.current[resolvedId]) {
      clearTimeout(updateTimersRef.current[resolvedId]);
      delete updateTimersRef.current[resolvedId];
    }
    delete pendingUpdatesRef.current[resolvedId];
    const remaining = notes.filter(n => n.id !== id);
    saveAndSyncNotes(remaining);
    if (!resolvedId.startsWith('note-')) {
      deleteNoteFromDatabase(resolvedId);
    }
    setDeleteConfirmId(null);
  };

  // Copy note content
  const handleCopyNote = (note: FinancialNote) => {
    const textToCopy = `${note.title ? `${note.title}\n\n` : ''}${note.content}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedId(note.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter notes
  const filteredNotes = useMemo(() => {
    return notes
      .filter(note => {
        const matchesQuery = 
          note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          note.content.toLowerCase().includes(searchQuery.toLowerCase());
        
        if (!matchesQuery) return false;

        if (activeFilter === 'pinned') return note.pinned;
        if (activeFilter !== 'all') return note.color === activeFilter;

        return true;
      })
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
      });
  }, [notes, searchQuery, activeFilter]);

  const pinnedCount = useMemo(() => notes.filter(n => n.pinned).length, [notes]);

  return (
    <>
      {/* Floating Action Button (Stacked above the calculator) */}
      <div className="fixed bottom-35 lg:bottom-24 right-4 sm:right-6 z-40">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white hover:scale-110 active:scale-95 transition-all shadow-xl border-t border-white/40 ring-1 ring-white/20 cursor-pointer relative ${
            isOpen 
              ? 'bg-linear-to-br from-amber-600 to-orange-700 shadow-orange-500/40 ring-2 ring-amber-400' 
              : 'bg-linear-to-br from-amber-500 via-amber-600 to-orange-600 shadow-amber-500/35 hover:shadow-amber-500/50'
          }`}
          title="Bloco de Notas Financeiras (Atalho: O)"
          aria-label="Abrir Bloco de Notas"
        >
          <StickyNote className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
          
          {/* Badge count */}
          {notes.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 px-1.5 min-w-5 h-5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black flex items-center justify-center shadow-md border-2 border-white dark:border-slate-900">
              {notes.length}
            </span>
          )}
        </button>
      </div>

      {/* Slide-over / Floating Window Modal */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 pointer-events-none flex items-end sm:items-center justify-end sm:p-6 p-3 pb-20 lg:pb-6">
            {/* Backdrop on mobile for focus */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-slate-900/30 dark:bg-black/60 backdrop-blur-xs pointer-events-auto sm:hidden"
            />

            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.96 }}
              transition={{ type: 'spring', damping: 28, stiffness: 350 }}
              className="pointer-events-auto w-full sm:w-115 md:w-130 max-h-[88vh] bg-white dark:bg-[#111728] border border-slate-200/90 dark:border-slate-800 shadow-2xl rounded-3xl overflow-hidden flex flex-col z-50 backdrop-blur-xl"
            >
              {/* Header */}
              <div className="p-4 sm:p-5 pb-3.5 bg-slate-50/90 dark:bg-[#0b101d]/90 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-linear-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-md shadow-amber-500/25 border-t border-white/30">
                    <StickyNote className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100 tracking-tight">
                        Bloco de Notas
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        {notes.length} {notes.length === 1 ? 'nota' : 'notas'}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                      Lembretes, metas e planejamento pessoal
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCreateNote}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black transition-all shadow-md shadow-amber-500/25 active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span className="hidden sm:inline">Nova Nota</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                    title="Fechar (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="p-3 sm:px-5 bg-white dark:bg-[#111728] border-b border-slate-100 dark:border-slate-800/60 shrink-0 space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar anotações por palavras-chave..."
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-700/80 rounded-xl text-xs font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filter Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
                  <button
                    onClick={() => setActiveFilter('all')}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                      activeFilter === 'all'
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    Todas ({notes.length})
                  </button>

                  <button
                    onClick={() => setActiveFilter('pinned')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                      activeFilter === 'pinned'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Pin className="w-3 h-3" /> Fixadas ({pinnedCount})
                  </button>

                  {NOTE_COLORS.map(c => {
                    const count = notes.filter(n => n.color === c.id).length;
                    if (count === 0 && activeFilter !== c.id) return null;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setActiveFilter(activeFilter === c.id ? 'all' : c.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] whitespace-nowrap transition-all cursor-pointer border ${
                          activeFilter === c.id
                            ? `${c.badgeClass} ring-2 ring-amber-500/20`
                            : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-zinc-400'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${c.dotClass}`} />
                        <span>{c.label.split('/')[0].trim()}</span>
                        <span className="opacity-70 text-[10px]">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes List / Content Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 max-h-[60vh] bg-slate-50/50 dark:bg-[#0c1220]/50">
                {filteredNotes.length === 0 ? (
                  <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 mb-3 shadow-xs">
                      <StickyNote className="w-7 h-7 stroke-[1.8]" />
                    </div>
                    <h4 className="text-sm font-black text-slate-800 dark:text-zinc-200">
                      {searchQuery ? 'Nenhuma nota encontrada' : 'Nenhuma anotação ainda'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-xs font-medium">
                      {searchQuery
                        ? 'Tente buscar por outro termo ou limpe os filtros de pesquisa.'
                        : 'Crie lembretes de contas, metas financeiras ou planejamento de compras do mês.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleCreateNote}
                      className="mt-4 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black shadow-md shadow-amber-500/30 transition-all cursor-pointer flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" /> Criar Primeira Nota
                    </button>
                  </div>
                ) : (
                  filteredNotes.map((note) => {
                    const colorConfig = NOTE_COLORS.find(c => c.id === note.color) || NOTE_COLORS[0];
                    const isDeleting = deleteConfirmId === note.id;
                    const isColorPickerOpen = activeColorPickerId === note.id;

                    return (
                      <motion.div
                        layout
                        key={note.id}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className={`rounded-2xl p-4 border transition-all shadow-xs relative group ${colorConfig.bgClass} ${colorConfig.borderClass}`}
                      >
                        {/* Top Note Bar: Pin, Title, Color & Actions */}
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <input
                            type="text"
                            value={note.title}
                            placeholder="Título da anotação..."
                            onChange={(e) => handleUpdateNote(note.id, { title: e.target.value })}
                            className={`flex-1 bg-transparent font-black text-xs sm:text-sm tracking-tight focus:outline-hidden border-b border-transparent focus:border-slate-400/50 dark:focus:border-slate-500 ${colorConfig.textClass} placeholder:text-slate-400 dark:placeholder:text-zinc-500`}
                          />

                          <div className="flex items-center gap-1 shrink-0">
                            {/* Pin / Unpin button */}
                            <button
                              type="button"
                              onClick={() => handleUpdateNote(note.id, { pinned: !note.pinned })}
                              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                                note.pinned
                                  ? 'bg-amber-500 text-white shadow-xs'
                                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-white/60 dark:hover:bg-slate-800/60'
                              }`}
                              title={note.pinned ? 'Desafixar nota' : 'Fixar no topo'}
                            >
                              {note.pinned ? <Pin className="w-3.5 h-3.5 fill-current" /> : <Pin className="w-3.5 h-3.5" />}
                            </button>

                            {/* Palette button */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setActiveColorPickerId(isColorPickerOpen ? null : note.id)}
                                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-white/60 dark:hover:bg-slate-800/60 rounded-lg transition-all cursor-pointer"
                                title="Mudar cor da nota"
                              >
                                <Palette className="w-3.5 h-3.5" />
                              </button>

                              {/* Color Picker Dropdown */}
                              {isColorPickerOpen && (
                                <div className="absolute right-0 top-full mt-1.5 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-20 flex gap-1.5">
                                  {NOTE_COLORS.map(c => (
                                    <button
                                      key={c.id}
                                      type="button"
                                      onClick={() => {
                                        handleUpdateNote(note.id, { color: c.id });
                                        setActiveColorPickerId(null);
                                      }}
                                      className={`w-5 h-5 rounded-full ${c.dotClass} hover:scale-125 transition-transform cursor-pointer ring-1 ring-black/10 dark:ring-white/10 ${
                                        note.color === c.id ? 'ring-2 ring-slate-900 dark:ring-white scale-110' : ''
                                      }`}
                                      title={c.label}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Copy button */}
                            <button
                              type="button"
                              onClick={() => handleCopyNote(note)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-white/60 dark:hover:bg-slate-800/60 rounded-lg transition-all cursor-pointer"
                              title="Copiar conteúdo"
                            >
                              {copiedId === note.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            {/* Delete button */}
                            {isDeleting ? (
                              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-lg border border-rose-300 dark:border-rose-700 shadow-xs">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNote(note.id)}
                                  className="px-2 py-0.5 bg-rose-500 text-white rounded text-[10px] font-bold hover:bg-rose-600 transition-colors"
                                >
                                  Excluir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmId(null)}
                                  className="px-1.5 py-0.5 text-slate-500 text-[10px] hover:text-slate-800 dark:hover:text-zinc-200"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(note.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white/60 dark:hover:bg-slate-800/60 rounded-lg transition-all cursor-pointer"
                                title="Excluir anotação"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Note Content Textarea */}
                        <textarea
                          value={note.content}
                          placeholder="Escreva seus lembretes, metas ou detalhes aqui..."
                          rows={Math.max(2, Math.min(8, note.content.split('\n').length + 1))}
                          onChange={(e) => handleUpdateNote(note.id, { content: e.target.value })}
                          className="w-full bg-transparent text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 font-medium resize-none focus:outline-hidden leading-relaxed"
                        />

                        {/* Bottom note metadata */}
                        <div className="mt-2.5 pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-[10px] text-slate-400 dark:text-zinc-500 font-medium">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {note.updatedAt ? new Date(note.updatedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Recente'}
                          </span>
                          
                          <div className="flex items-center gap-2">
                            {copiedId === note.id && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Copiado!
                              </span>
                            )}
                            <span className="capitalize px-1.5 py-0.5 rounded-md bg-black/5 dark:bg-white/5 text-[9px]">
                              {colorConfig.label.split('/')[0].trim()}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>

              {/* Footer Helper */}
              <div className="p-3 sm:px-5 bg-white dark:bg-[#0f1523] border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 font-medium shrink-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Sincronizado automaticamente com o banco de dados</span>
                </div>
                <span className="hidden sm:inline text-[10px] text-slate-400 dark:text-zinc-500">
                  Pressione <kbd className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded border border-slate-300 dark:border-slate-700 text-[9px] font-mono">Esc</kbd> para fechar
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
