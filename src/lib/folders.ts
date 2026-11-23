export interface StoredFolder {
  id?: string;
  name: string;
  color?: string;
}

function getCurrentUserId(): string {
  if (typeof window === 'undefined') return 'guest';
  try {
    const raw = localStorage.getItem('user_data');
    if (raw) {
      const parsed = JSON.parse(raw);
      return String(parsed.id || parsed._id || parsed.email || 'guest');
    }
  } catch {}
  return 'guest';
}

function getFolderStorageKey(): string {
  return `custom_folders_${getCurrentUserId()}`;
}

export function getStoredFolders(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const scoped = localStorage.getItem(getFolderStorageKey());
    if (scoped) {
      const parsed = JSON.parse(scoped);
      if (Array.isArray(parsed)) {
        return Array.from(
          new Set(parsed.map((item: any) => (typeof item === 'string' ? item : item?.name || '').trim()).filter(Boolean))
        ).sort((a, b) => a.localeCompare(b));
      }
    }
    // Fallback para chave legada não escopada
    const legacy = localStorage.getItem('custom_folders');
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed)) {
        const clean = Array.from(new Set(parsed.map((s: any) => String(s || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
        localStorage.setItem(getFolderStorageKey(), JSON.stringify(clean));
        return clean;
      }
    }
  } catch {}
  return [];
}

export function saveStoredFolders(folders: string[]): void {
  if (typeof window === 'undefined') return;
  const clean = Array.from(new Set(folders.map((f) => f.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  try {
    localStorage.setItem(getFolderStorageKey(), JSON.stringify(clean));
  } catch {}
  window.dispatchEvent(new CustomEvent('folders-updated', { detail: clean }));
}

export async function syncFoldersFromDatabase(token?: string): Promise<string[]> {
  if (typeof window === 'undefined') return [];
  const authToken = token || localStorage.getItem('token');
  if (!authToken || authToken === 'local-offline-mode') return getStoredFolders();

  try {
    const res = await fetch('/api/folders', {
      headers: { Authorization: `Bearer ${authToken}` },
      cache: 'no-store',
    });
    if (!res.ok) return getStoredFolders();
    const data = await res.json();
    if (Array.isArray(data)) {
      const names = data
        .map((f: any) => (typeof f === 'string' ? f : f?.name || '').trim())
        .filter(Boolean);
      saveStoredFolders(names);
      return names;
    }
  } catch {}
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
    return res.ok;
  } catch {
    return false;
  }
}

export async function renameFolderOnServer(oldName: string, newName: string): Promise<boolean> {
  const cleanOld = oldName.trim();
  const cleanNew = newName.trim();
  if (!cleanOld || !cleanNew || cleanOld === cleanNew) return false;

  const current = getStoredFolders().filter((f) => f !== cleanOld);
  if (!current.includes(cleanNew)) current.push(cleanNew);
  saveStoredFolders(current);

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token || token === 'local-offline-mode') return true;

  try {
    const res = await fetch('/api/folders', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ oldName: cleanOld, newName: cleanNew }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteFolderOnServer(name: string): Promise<boolean> {
  const clean = name.trim();
  if (!clean) return false;

  saveStoredFolders(getStoredFolders().filter((f) => f !== clean));

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token || token === 'local-offline-mode') return true;

  try {
    const res = await fetch(`/api/folders/${encodeURIComponent(clean)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}
