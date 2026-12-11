import { getStoredNotes, saveStoredNotes } from '../notes';
import { getStoredFuturePurchases, saveStoredFuturePurchases } from '../futurePurchases';
import { getStoredSavingsGoals, saveStoredSavingsGoals } from '../savingsGoals';
import { getStoredFolders, saveStoredFolders } from '../folders';
import { getCurrentUserId } from '../session';
import {
  getUserStorageKey,
  getCategories,
  saveCategories,
  getAccounts,
  saveAccounts,
  getBudgets,
  saveBudgets,
} from './storage';
import { getPreferences, savePreferences } from './preferences';
import { exportAllToDatabase } from './api';

/* Backup & Data Management Utilities */
export function exportBackupData() {
  const storedTxsRaw =
    localStorage.getItem(getUserStorageKey('cached_transactions')) ||
    localStorage.getItem('cached_transactions') ||
    localStorage.getItem('transactions') ||
    '[]';
  let parsedTransactions: unknown[] = [];
  try {
    const parsed = JSON.parse(storedTxsRaw);
    if (Array.isArray(parsed)) parsedTransactions = parsed;
  } catch {
    parsedTransactions = [];
  }

  const storedIncomesRaw =
    localStorage.getItem(getUserStorageKey('cached_incomes')) ||
    localStorage.getItem('cached_incomes') ||
    '[]';
  let parsedIncomes: unknown[] = [];
  try {
    const parsed = JSON.parse(storedIncomesRaw);
    if (Array.isArray(parsed)) parsedIncomes = parsed;
  } catch {
    parsedIncomes = [];
  }

  let profileSnapshot: Record<string, unknown> | null = null;
  try {
    const rawUser = localStorage.getItem('user_data');
    if (rawUser) {
      const u = JSON.parse(rawUser) as Record<string, unknown>;
      profileSnapshot = {
        id: u.id,
        email: u.email,
        name: u.name,
        phone: u.phone,
        occupation: u.occupation,
        bio: u.bio,
        termsAcceptedAt: u.termsAcceptedAt,
        privacyPolicyVersion: u.privacyPolicyVersion,
      };
    }
  } catch {
    profileSnapshot = null;
  }

  const backup = {
    version: '3.0',
    exportDate: new Date().toISOString(),
    lgpdPortabilityExport: true,
    userId: getCurrentUserId(),
    profile: profileSnapshot,
    transactions: parsedTransactions,
    incomes: parsedIncomes,
    folders: getStoredFolders(),
    customCategories: getCategories(),
    customAccounts: getAccounts(),
    user_budgets: getBudgets(),
    appPreferences: getPreferences(),
    notes: getStoredNotes(),
    futurePurchases: getStoredFuturePurchases(),
    savingsGoals: getStoredSavingsGoals(),
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', url);
  downloadAnchor.setAttribute('download', `planilha-financas-backup-${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const BACKUP_BULK_CHUNK_SIZE = 250;

async function postBulkInChunks(
  endpoint: string,
  items: unknown[],
  token: string,
): Promise<boolean> {
  for (let i = 0; i < items.length; i += BACKUP_BULK_CHUNK_SIZE) {
    const chunk = items.slice(i, i + BACKUP_BULK_CHUNK_SIZE);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ items: chunk }),
    });
    if (!res.ok) {
      return false;
    }
  }
  return true;
}

export async function importBackupData(jsonString: string): Promise<boolean> {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return false;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const isAuthenticated = Boolean(token && token !== 'local-offline-mode');

    const expenseList: any[] = [];
    const incomeList: any[] = [];

    if (parsed.transactions && Array.isArray(parsed.transactions)) {
      parsed.transactions.forEach((item: any) => {
        if (!item || typeof item !== 'object') return;
        if (item.type === 'income') incomeList.push(item);
        else expenseList.push(item);
      });
    }
    if (parsed.incomes && Array.isArray(parsed.incomes)) {
      parsed.incomes.forEach((item: any) => {
        if (!item || typeof item !== 'object') return;
        incomeList.push({ ...item, type: 'income' });
      });
    }

    if (isAuthenticated && token && (expenseList.length > 0 || incomeList.length > 0)) {
      const [expOk, incOk] = await Promise.all([
        expenseList.length > 0
          ? postBulkInChunks('/api/transactions/bulk', expenseList, token)
          : Promise.resolve(true),
        incomeList.length > 0
          ? postBulkInChunks('/api/incomes/bulk', incomeList, token)
          : Promise.resolve(true),
      ]);
      if (!expOk || !incOk) {
        return false;
      }
    }

    if (expenseList.length > 0) {
      localStorage.setItem(getUserStorageKey('cached_transactions'), JSON.stringify(expenseList));
    }
    if (incomeList.length > 0) {
      localStorage.setItem(getUserStorageKey('cached_incomes'), JSON.stringify(incomeList));
    }
    if (isAuthenticated && token && (expenseList.length > 0 || incomeList.length > 0)) {
      window.dispatchEvent(new Event('transactions-imported'));
    }

    if (parsed.folders && Array.isArray(parsed.folders)) {
      saveStoredFolders(parsed.folders);
    }
    if (parsed.customCategories && Array.isArray(parsed.customCategories)) {
      saveCategories(parsed.customCategories);
    }
    if (parsed.customAccounts && Array.isArray(parsed.customAccounts)) {
      saveAccounts(parsed.customAccounts);
    }
    if (parsed.user_budgets && typeof parsed.user_budgets === 'object' && !Array.isArray(parsed.user_budgets)) {
      saveBudgets(parsed.user_budgets);
    }
    if (parsed.appPreferences && typeof parsed.appPreferences === 'object' && !Array.isArray(parsed.appPreferences)) {
      savePreferences(parsed.appPreferences);
    }
    if (parsed.notes && Array.isArray(parsed.notes)) {
      saveStoredNotes(parsed.notes);
    }
    if (parsed.futurePurchases && Array.isArray(parsed.futurePurchases)) {
      saveStoredFuturePurchases(parsed.futurePurchases);
    }
    if (parsed.savingsGoals && Array.isArray(parsed.savingsGoals)) {
      saveStoredSavingsGoals(parsed.savingsGoals);
    }
    window.dispatchEvent(new Event('settings-updated'));
    window.dispatchEvent(new Event('preferences-updated'));

    // Sincronização automática de todas as coleções para o banco de dados MongoDB Atlas
    if (isAuthenticated && token) {
      const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
      const syncTasks: Promise<unknown>[] = [exportAllToDatabase(token).catch(() => {})];

      if (parsed.folders && Array.isArray(parsed.folders)) {
        for (const f of parsed.folders) {
          const folderName = typeof f === 'string' ? f.trim() : String(f?.name || '').trim();
          if (folderName) {
            syncTasks.push(
              fetch('/api/folders', {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({ name: folderName }),
              }).catch(() => {})
            );
          }
        }
      }

      if (parsed.notes && Array.isArray(parsed.notes) && parsed.notes.length > 0) {
        syncTasks.push(
          (async () => {
            const existingRes = await fetch('/api/notes', { headers: { Authorization: `Bearer ${token}` } });
            const existing = existingRes.ok ? await existingRes.json() : [];
            const existingKeys = new Set(
              Array.isArray(existing) ? existing.map((n: any) => `${n.title || ''}|${n.content || ''}`) : []
            );
            for (const note of parsed.notes) {
              const key = `${note?.title || ''}|${note?.content || ''}`;
              if (!existingKeys.has(key)) {
                await fetch('/api/notes', { method: 'POST', headers: authHeaders, body: JSON.stringify(note) }).catch(() => {});
              }
            }
          })().catch(() => {})
        );
      }

      if (parsed.futurePurchases && Array.isArray(parsed.futurePurchases) && parsed.futurePurchases.length > 0) {
        syncTasks.push(
          (async () => {
            const existingRes = await fetch('/api/future-purchases', { headers: { Authorization: `Bearer ${token}` } });
            const existing = existingRes.ok ? await existingRes.json() : [];
            const existingKeys = new Set(
              Array.isArray(existing) ? existing.map((p: any) => `${p.title || ''}|${p.targetDate || ''}|${p.amount || 0}`) : []
            );
            for (const fp of parsed.futurePurchases) {
              const key = `${fp?.title || ''}|${fp?.targetDate || ''}|${fp?.amount || 0}`;
              if (!existingKeys.has(key)) {
                await fetch('/api/future-purchases', { method: 'POST', headers: authHeaders, body: JSON.stringify(fp) }).catch(() => {});
              }
            }
          })().catch(() => {})
        );
      }

      if (parsed.savingsGoals && Array.isArray(parsed.savingsGoals) && parsed.savingsGoals.length > 0) {
        syncTasks.push(
          (async () => {
            const existingRes = await fetch('/api/savings-goals', { headers: { Authorization: `Bearer ${token}` } });
            const existing = existingRes.ok ? await existingRes.json() : [];
            const existingKeys = new Set(
              Array.isArray(existing) ? existing.map((g: any) => `${g.title || ''}|${g.targetAmount || 0}`) : []
            );
            for (const sg of parsed.savingsGoals) {
              const key = `${sg?.title || ''}|${sg?.targetAmount || 0}`;
              if (!existingKeys.has(key)) {
                await fetch('/api/savings-goals', { method: 'POST', headers: authHeaders, body: JSON.stringify(sg) }).catch(() => {});
              }
            }
          })().catch(() => {})
        );
      }

      await Promise.allSettled(syncTasks);
    }

    return true;
  } catch (e) {
    console.error('Failed to import backup JSON', e);
    return false;
  }
}
