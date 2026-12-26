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
  hideFab?: boolean;
}

export function NotesWidget({
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  hideFab = false,
}: NotesWidgetProps = {}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const setIsOpen = (open: boolean) => {
    if (controlledOnClose && !open) {
      controlledOnClose();
    }
    setInternalIsOpen(open);
  };

  const [notes, setNotes] = useState<FinancialNote[]>(() => getStoredNotes());
  const notesRef = useRef(notes);
  notesRef.current = notes;
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'pinned' | NoteColor>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [activeColorPickerId, setActiveColorPickerId] = useState<string | null>(null);
  const updateTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingUpdatesRef = useRef<Record<string, Partial<FinancialNote>>>({});
  const pendingDeletesRef = useRef<Set<string>>(new Set());
  const idMapRef = useRef<Record<string, string>>({});
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync with storage and server on mount & session changes
  useEffect(() => {
    const resetRefsAndSync = () => {
      Object.values(updateTimersRef.current).forEach(clearTimeout);
      updateTimersRef.current = {};
      pendingUpdatesRef.current = {};
      pendingDeletesRef.current.clear();
      idMapRef.current = {};
      fetchNotesFromDatabase().then((fetched) => {
        if (Array.isArray(fetched)) {
          setNotes(fetched);
        }
      });
    };

    resetRefsAndSync();

    const handleExternalToggle = () => {
      setInternalIsOpen((prev) => {
        const next = !prev;
        if (!next && controlledOnClose) {
          controlledOnClose();
        }
        return next;
      });
    };

    const handleStorageUpdate = (e: Event) => {
      const custom = e as CustomEvent<FinancialNote[] | undefined>;
      if (custom.detail) {
        setNotes(custom.detail);
      } else {
        setNotes(getStoredNotes());
      }
    };

    window.addEventListener('toggle-notes', handleExternalToggle);
    window.addEventListener('financial-notes-updated', handleStorageUpdate);
    window.addEventListener('session-updated', resetRefsAndSync);

    return () => {
      window.removeEventListener('toggle-notes', handleExternalToggle);
      window.removeEventListener('financial-notes-updated', handleStorageUpdate);
      window.removeEventListener('session-updated', resetRefsAndSync);
      // Descarrega atualizações pendentes com keepalive ao fechar/desmontar para evitar perda silenciosa de edições
      for (const [noteId, timer] of Object.entries(updateTimersRef.current)) {
        clearTimeout(timer);
        delete updateTimersRef.current[noteId];
        const payload = pendingUpdatesRef.current[noteId];
        delete pendingUpdatesRef.current[noteId];
        if (payload && !noteId.startsWith('note-')) {
          void updateNoteInDatabase(noteId, payload, { keepalive: true });
        }
      }
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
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

    const nextList = [newNote, ...notesRef.current];
    saveAndSyncNotes(nextList);

    createNoteInDatabase(newNote).then((saved) => {
      if (saved && saved.id) {
        // Se o usuário excluiu a nota enquanto o POST estava em andamento, exclui no servidor
        if (pendingDeletesRef.current.has(tempId)) {
          pendingDeletesRef.current.delete(tempId);
          delete pendingUpdatesRef.current[tempId];
          deleteNoteFromDatabase(saved.id);
          return;
        }
        idMapRef.current[tempId] = saved.id;
        const queued = pendingUpdatesRef.current[tempId];
        if (queued) {
          delete pendingUpdatesRef.current[tempId];
          updateNoteInDatabase(saved.id, queued);
        }
        const withRealId = notesRef.current.map((n) => (n.id === tempId ? { ...n, id: saved.id } : n));
        setNotes(withRealId);
        saveStoredNotes(withRealId);
      }
    });
  };

  // Update note (debounced DB sync)
  const handleUpdateNote = (id: string, updates: Partial<FinancialNote>) => {
    const updated = notesRef.current.map((n) => {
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
    const remaining = notesRef.current.filter((n) => n.id !== id);
    saveAndSyncNotes(remaining);
    if (resolvedId.startsWith('note-')) {
      pendingDeletesRef.current.add(resolvedId);
    } else {
      deleteNoteFromDatabase(resolvedId);
    }
    setDeleteConfirmId(null);
  };

  // Copy note content
  const handleCopyNote = async (note: FinancialNote) => {
    const textToCopy = `${note.title ? `${note.title}\n\n` : ''}${note.content}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(note.id);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked or unavailable
    }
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
      {!hideFab && (
        <div className="hidden lg:block fixed bottom-20 right-6 z-40">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors shadow-md cursor-pointer relative border ${
              isOpen
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                : 'bg-white dark:bg-[#161920] text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-[#2a2d37] hover:bg-zinc-50 dark:hover:bg-[#1e222b]'
            }`}
            title="Bloco de Notas"
            aria-label="Abrir Bloco de Notas"
          >
            <StickyNote className="w-4.5 h-4.5 stroke-2" />

            {notes.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 px-1 min-w-4.5 h-4.5 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-semibold flex items-center justify-center border border-white dark:border-[#0b0c0f]">
                {notes.length}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Slide-over / Bottom Sheet Modal */}
      <AnimatePresence>
        {isOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Bloco de Notas Financeiras"
            className="fixed inset-0 z-50 pointer-events-none flex items-end sm:items-center justify-end sm:p-6 p-0"
          >
            {/* Backdrop on mobile for focus */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-zinc-900/40 dark:bg-black/65 backdrop-blur-xs pointer-events-auto sm:hidden"
            />

            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.98 }}
              transition={{ type: 'spring', damping: 28, stiffness: 350 }}
              className="pointer-events-auto w-full sm:w-115 md:w-130 max-h-[88dvh] bg-(--surface-card) border-t sm:border border-zinc-200/90 dark:border-[#242730] shadow-2xl rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col z-50 backdrop-blur-xl pb-safe"
            >
              {/* Header */}
              <div className="p-4 sm:p-5 pb-3.5 bg-zinc-50/90 dark:bg-[#181b21]/90 border-b border-(--border-hairline) flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center">
                    <StickyNote className="w-4.5 h-4.5 stroke-2" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
                        Bloco de Notas
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        {notes.length} {notes.length === 1 ? 'nota' : 'notas'}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      Lembretes, metas e planejamento pessoal
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCreateNote}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span className="hidden sm:inline">Nova Nota</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-[#1f232c] rounded-xl transition-all cursor-pointer"
                    title="Fechar (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="p-3 sm:px-5 bg-(--surface-card) border-b border-zinc-100 dark:border-[#242730] shrink-0 space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar anotações por palavras-chave..."
                    className="w-full pl-9 pr-8 py-2 bg-zinc-50 dark:bg-[#13151a]/60 border border-zinc-200/90 dark:border-[#2f333e] rounded-xl text-xs font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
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
                        ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-xs'
                        : 'bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-[#262a35]'
                    }`}
                  >
                    Todas ({notes.length})
                  </button>

                  <button
                    onClick={() => setActiveFilter('pinned')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                      activeFilter === 'pinned'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-[#262a35]'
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
                            : 'bg-zinc-50 dark:bg-[#13151a]/60 border-(--border-hairline) text-zinc-600 dark:text-zinc-400'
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
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 max-h-[60vh] bg-zinc-50/50 dark:bg-[#181b21]/50">
                {filteredNotes.length === 0 ? (
                  <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 mb-3 shadow-xs">
                      <StickyNote className="w-7 h-7 stroke-[1.8]" />
                    </div>
                    <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                      {searchQuery ? 'Nenhuma nota encontrada' : 'Nenhuma anotação ainda'}
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs font-medium">
                      {searchQuery
                        ? 'Tente buscar por outro termo ou limpe os filtros de pesquisa.'
                        : 'Crie lembretes de contas, metas financeiras ou planejamento de compras do mês.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleCreateNote}
                      className="mt-4 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-md transition-all cursor-pointer flex items-center gap-2"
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
                            autoCapitalize="sentences"
                            autoCorrect="on"
                            spellCheck
                            value={note.title}
                            placeholder="Título da anotação..."
                            onChange={(e) => handleUpdateNote(note.id, { title: e.target.value })}
                            className={`flex-1 bg-transparent font-semibold text-xs sm:text-sm tracking-tight focus:outline-hidden border-b border-transparent focus:border-zinc-400/50 dark:focus:border-zinc-500 ${colorConfig.textClass} placeholder:text-zinc-400 dark:placeholder:text-zinc-500`}
                          />

                          <div className="flex items-center gap-1 shrink-0">
                            {/* Pin / Unpin button */}
                            <button
                              type="button"
                              onClick={() => handleUpdateNote(note.id, { pinned: !note.pinned })}
                              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                                note.pinned
                                  ? 'bg-amber-500 text-white shadow-xs'
                                  : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-white/60 dark:hover:bg-[#1f232c]/60'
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
                                className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-white/60 dark:hover:bg-[#1f232c]/60 rounded-lg transition-all cursor-pointer"
                                title="Mudar cor da nota"
                              >
                                <Palette className="w-3.5 h-3.5" />
                              </button>

                              {/* Color Picker Dropdown */}
                              {isColorPickerOpen && (
                                <div className="absolute right-0 top-full mt-1.5 p-2 bg-(--surface-card) border border-(--border-hairline) rounded-xl shadow-xl z-20 flex gap-1.5">
                                  {NOTE_COLORS.map(c => (
                                    <button
                                      key={c.id}
                                      type="button"
                                      onClick={() => {
                                        handleUpdateNote(note.id, { color: c.id });
                                        setActiveColorPickerId(null);
                                      }}
                                      className={`w-5 h-5 rounded-full ${c.dotClass} hover:scale-125 transition-transform cursor-pointer ring-1 ring-black/10 dark:ring-white/10 ${
                                        note.color === c.id ? 'ring-2 ring-zinc-900 dark:ring-white scale-110' : ''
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
                              className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-white/60 dark:hover:bg-[#1f232c]/60 rounded-lg transition-all cursor-pointer"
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
                              <div className="flex items-center gap-1 bg-white dark:bg-[#1c2028] p-0.5 rounded-lg border border-rose-300 dark:border-rose-700 shadow-xs">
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
                                  className="px-1.5 py-0.5 text-zinc-500 text-[10px] hover:text-zinc-800 dark:hover:text-zinc-200"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(note.id)}
                                className="p-1.5 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white/60 dark:hover:bg-[#1f232c]/60 rounded-lg transition-all cursor-pointer"
                                title="Excluir anotação"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Note Content Textarea */}
                        <textarea
                          autoCapitalize="sentences"
                          autoCorrect="on"
                          spellCheck
                          value={note.content}
                          placeholder="Escreva seus lembretes, metas ou detalhes aqui..."
                          rows={Math.max(2, Math.min(8, note.content.split('\n').length + 1))}
                          onChange={(e) => handleUpdateNote(note.id, { content: e.target.value })}
                          className="w-full bg-transparent text-xs text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 font-medium resize-none focus:outline-hidden leading-relaxed"
                        />

                        {/* Bottom note metadata */}
                        <div className="mt-2.5 pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-[10px] text-zinc-400 dark:text-zinc-500 font-medium">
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
              <div className="p-3 sm:px-5 bg-white dark:bg-[#181b21] border-t border-(--border-hairline) flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 font-medium shrink-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Sincronizado automaticamente com o banco de dados</span>
                </div>
                <span className="hidden sm:inline text-[10px] text-zinc-400 dark:text-zinc-500">
                  Pressione <kbd className="px-1 py-0.5 bg-zinc-100 dark:bg-[#1c2028] rounded border border-zinc-300 dark:border-[#2f333e] text-[9px] font-mono">Esc</kbd> para fechar
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
