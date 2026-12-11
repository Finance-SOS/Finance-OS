import { getCurrentUserId, notifySessionExpired } from './session';

export interface StoredFolder {
  id?: string;
  name: string;
  color?: string;
}

function getFolderStorageKey(): string {
  const userId = getCurrentUserId();
  return userId ? `custom_folders_${userId}` : 'custom_folders_guest';
}

export function getStoredFolders(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const scoped = localStorage.getItem(getFolderStorageKey());
    if (scoped) {
      const parsed = JSON.parse(scoped);
      if (Array.isArray(parsed)) {
        return Array.from(
          new Set(
            parsed
              .map((item: unknown) =>
                (typeof item === 'string' ? item : String((item as { name?: string })?.name || '')).trim()
              )
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b));
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveStoredFolders(folders: string[]): void {
  if (typeof window === 'undefined') return;
  const clean = Array.from(new Set(folders.map((f) => f.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );
  try {
    localStorage.setItem(getFolderStorageKey(), JSON.stringify(clean));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('folders-updated', { detail: clean }));
}

export async function syncFoldersFromDatabase(
  token?: string,
  options?: { throwOnError?: boolean }
): Promise<string[]> {
  if (typeof window === 'undefined') return [];
  const authToken = token || localStorage.getItem('token');
  if (!authToken || authToken === 'local-offline-mode') return getStoredFolders();

  try {
    const res = await fetch('/api/folders', {
      headers: { Authorization: `Bearer ${authToken}` },
      cache: 'no-store',
    });
    if (localStorage.getItem('token') !== authToken) return [];
    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      if (options?.throwOnError) throw new Error('Sessão expirada');
      return getStoredFolders();
    }
    if (!res.ok) {
      if (options?.throwOnError) throw new Error(`HTTP ${res.status}`);
      return getStoredFolders();
    }
    const data = await res.json();
    if (localStorage.getItem('token') !== authToken) return [];
    if (Array.isArray(data)) {
      const names = data
        .map((f: unknown) =>
          (typeof f === 'string' ? f : String((f as { name?: string })?.name || '')).trim()
        )
        .filter(Boolean);
      saveStoredFolders(names);
      return names;
    }
  } catch (error) {
    if (options?.throwOnError) throw error;
  }
  return getStoredFolders();
}

export async function createFolderOnServer(name: string, color = '#6366f1'): Promise<boolean> {
  const clean = name.trim();
  if (!clean) return false;

  const current = getStoredFolders();
  if (!current.includes(clean)) {
    saveStoredFolders([...current, clean]);
  }

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token || token === 'local-offline-mode') return true;

  try {
    const res = await fetch('/api/folders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: clean, color }),
    });
    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      return false;
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function renameFolderOnServer(oldName: string, newName: string): Promise<boolean> {
  const cleanOld = oldName.trim();
  const cleanNew = newName.trim();
  if (!cleanOld || !cleanNew || cleanOld === cleanNew) return false;

  const previous = getStoredFolders();
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token || token === 'local-offline-mode') {
    const next = previous.filter((f) => f !== cleanOld);
    if (!next.includes(cleanNew)) next.push(cleanNew);
    saveStoredFolders(next);
    return true;
  }

  try {
    const res = await fetch('/api/folders', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ oldName: cleanOld, newName: cleanNew }),
    });
    if (localStorage.getItem('token') !== token) return false;
    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      return false;
    }
    if (res.ok) {
      const next = previous.filter((f) => f !== cleanOld);
      if (!next.includes(cleanNew)) next.push(cleanNew);
      saveStoredFolders(next);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function deleteFolderOnServer(name: string): Promise<boolean> {
  const clean = name.trim();
  if (!clean) return false;

  const previous = getStoredFolders();
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token || token === 'local-offline-mode') {
    saveStoredFolders(previous.filter((f) => f !== clean));
    return true;
  }

  try {
    const res = await fetch(`/api/folders/${encodeURIComponent(clean)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (localStorage.getItem('token') !== token) return false;
    if (res.status === 401 || res.status === 403) {
      notifySessionExpired();
      return false;
    }
    if (res.ok) {
      saveStoredFolders(previous.filter((f) => f !== clean));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
