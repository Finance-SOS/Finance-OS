import { FinancialNote, NoteColor } from '../types';
import { getCurrentUserId, notifySessionExpired } from './session';

export const NOTE_COLORS: {
  id: NoteColor;
  label: string;
  bgClass: string;
  borderClass: string;
  badgeClass: string;
  textClass: string;
  dotClass: string;
}[] = [
  {
    id: 'amber',
    label: 'Âmbar / Post-It',
    bgClass: 'bg-amber-500/10 dark:bg-amber-950/30',
    borderClass: 'border-amber-400/40 dark:border-amber-500/30',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    textClass: 'text-amber-950 dark:text-amber-100',
    dotClass: 'bg-amber-500',
  },
  {
    id: 'emerald',
    label: 'Esmeralda / Metas',
    bgClass: 'bg-emerald-500/10 dark:bg-emerald-950/30',
    borderClass: 'border-emerald-400/40 dark:border-emerald-500/30',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    textClass: 'text-emerald-950 dark:text-emerald-100',
    dotClass: 'bg-emerald-500',
  },
  {
    id: 'indigo',
    label: 'Índigo / Essencial',
    bgClass: 'bg-indigo-500/10 dark:bg-indigo-950/30',
    borderClass: 'border-indigo-400/40 dark:border-indigo-500/30',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    textClass: 'text-indigo-950 dark:text-indigo-100',
    dotClass: 'bg-indigo-500',
  },
  {
    id: 'rose',
    label: 'Rosa / Urgente',
    bgClass: 'bg-rose-500/10 dark:bg-rose-950/30',
    borderClass: 'border-rose-400/40 dark:border-rose-500/30',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    textClass: 'text-rose-950 dark:text-rose-100',
    dotClass: 'bg-rose-500',
  },
  {
    id: 'purple',
    label: 'Violeta / Sonhos',
    bgClass: 'bg-purple-500/10 dark:bg-purple-950/30',
    borderClass: 'border-purple-400/40 dark:border-purple-500/30',
    badgeClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
    textClass: 'text-purple-950 dark:text-purple-100',
    dotClass: 'bg-purple-500',
  },
  {
    id: 'slate',
    label: 'Grafite / Neutro',
    bgClass: 'bg-zinc-500/10 dark:bg-[#13151a]/40',
    borderClass: 'border-zinc-300 dark:border-[#2f333e]',
    badgeClass: 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30',
    textClass: 'text-zinc-900 dark:text-zinc-100',
    dotClass: 'bg-zinc-500',
  },
];

function getStorageKey(): string {
  const userId = getCurrentUserId();
  return userId ? `financial_notes_${userId}` : 'financial_notes_default';
}

export function getStoredNotes(): FinancialNote[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Failed to parse notes from storage', error);
    return [];
  }
}

export function saveStoredNotes(notes: FinancialNote[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(notes));
    window.dispatchEvent(new CustomEvent('financial-notes-updated', { detail: notes }));
  } catch (error) {
    console.error('Failed to save notes to storage', error);
  }
}

function normalizeNote(raw: Record<string, unknown>): FinancialNote {
  return {
    ...(raw as unknown as FinancialNote),
    id: String(raw.id || raw._id || ''),
  };
}

export async function fetchNotesFromDatabase(options?: { throwOnError?: boolean }): Promise<FinancialNote[]> {
  try {
    const token = localStorage.getItem('token');
    if (!token || token === 'local-offline-mode') return getStoredNotes();

    const response = await fetch('/api/notes', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (localStorage.getItem('token') !== token) return [];

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      if (options?.throwOnError) throw new Error('Sessão expirada');
      return getStoredNotes();
    }
    if (!response.ok) {
      if (options?.throwOnError) throw new Error(`HTTP ${response.status}`);
      return getStoredNotes();
    }

    const data = await response.json();
    if (localStorage.getItem('token') !== token) return [];

    if (Array.isArray(data)) {
      const normalized = data.map((d: Record<string, unknown>) => normalizeNote(d));
      saveStoredNotes(normalized);
      return normalized;
    }
    return getStoredNotes();
  } catch (error) {
    if (options?.throwOnError) throw error;
    console.warn('Could not sync notes with database, using local cache', error);
    return getStoredNotes();
  }
}

export async function createNoteInDatabase(note: Partial<FinancialNote>): Promise<FinancialNote | null> {
  try {
    const token = localStorage.getItem('token');
    if (!token || token === 'local-offline-mode') return null;

    const response = await fetch('/api/notes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(note),
    });

    if (localStorage.getItem('token') !== token) return null;

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      return null;
    }
    if (response.ok) {
      const data = (await response.json()) as Record<string, unknown>;
      return normalizeNote(data);
    }
    return null;
  } catch (error) {
    console.error('Failed to create note in database', error);
    return null;
  }
}

export async function updateNoteInDatabase(
  id: string,
  updates: Partial<FinancialNote>,
  options?: { keepalive?: boolean }
): Promise<FinancialNote | null> {
  try {
    const token = localStorage.getItem('token');
    if (!token || token === 'local-offline-mode') return null;

    const body = JSON.stringify(updates);
    const response = await fetch(`/api/notes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body,
      keepalive: Boolean(options?.keepalive && body.length < 60_000),
    });

    if (localStorage.getItem('token') !== token) return null;

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      return null;
    }
    if (response.ok) {
      const data = (await response.json()) as Record<string, unknown>;
      return normalizeNote(data);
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
    if (!token || token === 'local-offline-mode') return true;

    const response = await fetch(`/api/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (localStorage.getItem('token') !== token) return false;

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      return false;
    }
    return response.ok;
  } catch (error) {
    console.error('Failed to delete note from database', error);
    return false;
  }
}
