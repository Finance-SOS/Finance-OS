import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { clearSession, getSessionInfo, initSession } from '../session';
import {
  isSettingDirty,
  saveProfileAuto,
  updateUserProfile,
  importBackupData,
} from '../settings';
import { fetchNotesFromDatabase, getStoredNotes } from '../notes';
import { syncFoldersFromDatabase, getStoredFolders } from '../folders';
import { fetchFuturePurchasesFromDatabase, getStoredFuturePurchases } from '../futurePurchases';
import { fetchSavingsGoalsFromDatabase, getStoredSavingsGoals } from '../savingsGoals';

class MemoryStorage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, String(v));
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
  clear() {
    this.map.clear();
  }
}

describe('Session cleanup, profile sync & logout race protections', () => {
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    const storage = new MemoryStorage();
    const target = new EventTarget();
    const fakeWindow = Object.assign(target, {
      localStorage: storage,
    });
    vi.stubGlobal('window', fakeWindow);
    vi.stubGlobal('localStorage', storage);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      vi.stubGlobal('window', originalWindow);
    }
    if (originalLocalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      vi.stubGlobal('localStorage', originalLocalStorage);
    }
    globalThis.fetch = originalFetch;
  });

  it('clearSession removes _default and _guest fallback storage keys and getSessionInfo avoids NaN', () => {
    initSession('tok_1', { id: 'u1', email: 'a@b.com', name: 'Ana' });
    localStorage.setItem('financial_notes_default', '[{"id":"1"}]');
    localStorage.setItem('custom_folders_guest', '["Casa"]');
    localStorage.setItem('future_purchases_default', '[{"id":"fp1"}]');
    localStorage.setItem('savings_goals_default', '[{"id":"sg1"}]');

    clearSession('manual');

    expect(localStorage.getItem('financial_notes_default')).toBeNull();
    expect(localStorage.getItem('custom_folders_guest')).toBeNull();
    expect(localStorage.getItem('future_purchases_default')).toBeNull();
    expect(localStorage.getItem('savings_goals_default')).toBeNull();

    localStorage.setItem('token', 'tok_2');
    localStorage.setItem('session_start_time', 'not-a-number');
    localStorage.setItem('session_last_activity', 'corrupt');
    const info = getSessionInfo();
    expect(info.startTime).toBeNull();
    expect(info.lastActivity).toBeNull();
    expect(info.elapsedMs).toBe(0);
  });

  it('clears dirty_profile on successful PUT even when clock advances >=1ms and rolls back saveProfileAuto on 4xx', async () => {
    initSession('tok_profile', { id: 'u_prof', email: 'p@example.com', name: 'Original Name' });

    let fakeNow = 1_700_000_000_000;
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => {
      fakeNow += 5; // Simula >=1ms entre leitura e markSettingDirty
      return fakeNow;
    });

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: { id: 'u_prof', email: 'p@example.com', name: 'Saved Name' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as typeof fetch;

    const okRes = await updateUserProfile({ name: 'Saved Name' });
    expect(okRes.success).toBe(true);
    expect(isSettingDirty('profile')).toBe(false);
    expect(JSON.parse(localStorage.getItem('user_data') || '{}').name).toBe('Saved Name');
    nowSpy.mockRestore();

    // Testa rollback de saveProfileAuto quando o servidor rejeita com 400
    vi.useFakeTimers();
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Nome inválido' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as typeof fetch;

    saveProfileAuto({ name: 'Rejected Draft' }, 100);
    expect(JSON.parse(localStorage.getItem('user_data') || '{}').name).toBe('Rejected Draft');

    await vi.advanceTimersByTimeAsync(150);
    expect(isSettingDirty('profile')).toBe(false);
    expect(JSON.parse(localStorage.getItem('user_data') || '{}').name).toBe('Saved Name');
  });

  it('aborts localStorage writes when user logs out while workspace fetches are in flight', async () => {
    initSession('tok_inflight', { id: 'u_race', email: 'race@example.com', name: 'Race' });

    let resolveFetch!: () => void;
    const gate = new Promise<void>((resolve) => {
      resolveFetch = resolve;
    });

    globalThis.fetch = vi.fn().mockImplementation(async (url: string) => {
      await gate;
      if (url.includes('/api/folders')) {
        return new Response(JSON.stringify([{ name: 'Privada' }]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify([{ _id: 'abc123', title: 'Segredo', blocks: [] }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const pNotes = fetchNotesFromDatabase();
    const pFolders = syncFoldersFromDatabase('tok_inflight');
    const pPurchases = fetchFuturePurchasesFromDatabase();
    const pGoals = fetchSavingsGoalsFromDatabase();

    // Usuário desloga antes das respostas chegarem
    clearSession('manual');
    resolveFetch();

    await Promise.all([pNotes, pFolders, pPurchases, pGoals]);

    expect(getStoredNotes()).toEqual([]);
    expect(getStoredFolders()).toEqual([]);
    expect(getStoredFuturePurchases()).toEqual([]);
    expect(getStoredSavingsGoals()).toEqual([]);
  });

  it('does not overwrite cached_transactions in localStorage when authenticated backup upload fails', async () => {
    initSession('tok_bkp', { id: 'u_bkp', email: 'bkp@example.com', name: 'Bkp' });
    localStorage.setItem('cached_transactions_u_bkp', JSON.stringify([{ id: 'orig_1', description: 'Original' }]));

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Falha no servidor' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as typeof fetch;

    const ok = await importBackupData(
      JSON.stringify({
        transactions: [{ id: 'new_1', description: 'Backup Novo', amount: 100, type: 'expense', date: '2026-12-01' }],
      })
    );

    expect(ok).toBe(false);
    const stored = JSON.parse(localStorage.getItem('cached_transactions_u_bkp') || '[]');
    expect(stored).toEqual([{ id: 'orig_1', description: 'Original' }]);
  });
});
