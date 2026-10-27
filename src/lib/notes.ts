import { FinancialNote, NoteColor } from '../types';

export const NOTE_COLORS: { id: NoteColor; label: string; bgClass: string; borderClass: string; badgeClass: string; textClass: string; dotClass: string }[] = [
  { 
    id: 'amber', 
    label: 'Âmbar / Post-It', 
    bgClass: 'bg-amber-500/10 dark:bg-amber-950/30', 
    borderClass: 'border-amber-400/40 dark:border-amber-500/30',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    textClass: 'text-amber-950 dark:text-amber-100',
    dotClass: 'bg-amber-500'
  },
  { 
    id: 'emerald', 
    label: 'Esmeralda / Metas', 
    bgClass: 'bg-emerald-500/10 dark:bg-emerald-950/30', 
    borderClass: 'border-emerald-400/40 dark:border-emerald-500/30',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    textClass: 'text-emerald-950 dark:text-emerald-100',
    dotClass: 'bg-emerald-500'
  },
  { 
    id: 'indigo', 
    label: 'Índigo / Essencial', 
    bgClass: 'bg-indigo-500/10 dark:bg-indigo-950/30', 
    borderClass: 'border-indigo-400/40 dark:border-indigo-500/30',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    textClass: 'text-indigo-950 dark:text-indigo-100',
    dotClass: 'bg-indigo-500'
  },
  { 
    id: 'rose', 
    label: 'Rosa / Urgente', 
    bgClass: 'bg-rose-500/10 dark:bg-rose-950/30', 
    borderClass: 'border-rose-400/40 dark:border-rose-500/30',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    textClass: 'text-rose-950 dark:text-rose-100',
    dotClass: 'bg-rose-500'
  },
  { 
    id: 'purple', 
    label: 'Violeta / Sonhos', 
    bgClass: 'bg-purple-500/10 dark:bg-purple-950/30', 
    borderClass: 'border-purple-400/40 dark:border-purple-500/30',
    badgeClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
    textClass: 'text-purple-950 dark:text-purple-100',
    dotClass: 'bg-purple-500'
  },
  { 
    id: 'slate', 
    label: 'Grafite / Neutro', 
    bgClass: 'bg-slate-500/10 dark:bg-slate-900/40', 
    borderClass: 'border-slate-300 dark:border-slate-700/60',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
    textClass: 'text-slate-900 dark:text-slate-100',
    dotClass: 'bg-slate-500'
  },
];

const DEFAULT_STARTER_NOTES: FinancialNote[] = [
  {
    id: 'note-welcome-1',
    title: '🎯 Metas de Economia do Mês',
    content: '• Guardar pelo menos 20% das receitas para reserva de emergência\n• Comparar preços antes de compras acima de R$ 200\n• Acompanhar o teto das categorias de Alimentação e Lazer',
    color: 'emerald',
    pinned: true,
    category: 'Metas',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'note-welcome-2',
    title: '📌 Lembretes Importantes',
    content: '• Renegociar fatura do plano de internet até dia 15\n• Conferir vencimento das faturas na aba Visão Geral\n• Guardar comprovantes de despesas médicas para o IRPF',
    color: 'amber',
    pinned: false,
    category: 'Lembretes',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

function getCurrentUserId(): string | null {
  try {
    const raw = localStorage.getItem('user_data');
    if (!raw) return null;
    const user = JSON.parse(raw);
    return user?.id || user?._id || user?.userId || null;
  } catch {
    return null;
  }
}

function getStorageKey(): string {
  const userId = getCurrentUserId();
  return userId ? `financial_notes_${userId}` : 'financial_notes_default';
}

export function getStoredNotes(): FinancialNote[] {
  try {
    const key = getStorageKey();
    const raw = localStorage.getItem(key);
    if (!raw) {
      return DEFAULT_STARTER_NOTES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_STARTER_NOTES;
  } catch (error) {
    console.error('Failed to parse notes from storage', error);
    return DEFAULT_STARTER_NOTES;
  }
}

export function saveStoredNotes(notes: FinancialNote[]): void {
  try {
    const key = getStorageKey();
    localStorage.setItem(key, JSON.stringify(notes));
    window.dispatchEvent(new CustomEvent('financial-notes-updated', { detail: notes }));
  } catch (error) {
    console.error('Failed to save notes to storage', error);
  }
}

export async function fetchNotesFromDatabase(): Promise<FinancialNote[]> {
  try {
    const token = localStorage.getItem('token');
    if (!token) return getStoredNotes();

    const response = await fetch('/api/notes', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      return getStoredNotes();
    }

    const data = await response.json();
    if (Array.isArray(data)) {
      if (data.length === 0) {
        // If DB is completely empty for this user, seed starter notes
        const starter = getStoredNotes();
        for (const note of starter) {
          await createNoteInDatabase(note);
        }
        return starter;
      }
      saveStoredNotes(data);
      return data;
    }
    return getStoredNotes();
  } catch (error) {
    console.warn('Could not sync notes with database, using local cache', error);
    return getStoredNotes();
  }
}

export async function createNoteInDatabase(note: Partial<FinancialNote>): Promise<FinancialNote | null> {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const response = await fetch('/api/notes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(note)
    });

    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch (error) {
    console.error('Failed to create note in database', error);
    return null;
  }
}

export async function updateNoteInDatabase(id: string, updates: Partial<FinancialNote>): Promise<FinancialNote | null> {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const response = await fetch(`/api/notes/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(updates)
    });

    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch (error) {
    console.error('Failed to update note in database', error);
    return null;
  }
}

export async function deleteNoteFromDatabase(id: string): Promise<boolean> {
  try {
    const token = localStorage.getItem('token');
    if (!token) return true;

    const response = await fetch(`/api/notes/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    return response.ok;
  } catch (error) {
    console.error('Failed to delete note from database', error);
    return false;
  }
}
