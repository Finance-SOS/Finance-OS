export interface SyncVersions {
  transactions: string;
  incomes: string;
  folders: string;
  categories: string;
  accounts: string;
  budgets: string;
  preferences: string;
  notes: string;
  futurePurchases: string;
  savingsGoals: string;
  profile: string;
}

export type SyncDomain = keyof SyncVersions;

export const SYNC_DOMAINS: readonly SyncDomain[] = [
  'transactions',
  'incomes',
  'folders',
  'categories',
  'accounts',
  'budgets',
  'preferences',
  'notes',
  'futurePurchases',
  'savingsGoals',
  'profile',
] as const;

export type FetchSyncResult =
  | { status: 'ok'; versions: SyncVersions; serverTime: number }
  | { status: 'unauthorized' }
  | { status: 'rate_limited' }
  | { status: 'error' };

let initialBootstrapSyncState: { token: string; versions: SyncVersions; capturedAt: number } | null =
  null;

export function setInitialSyncVersions(token: string, versions: SyncVersions): void {
  initialBootstrapSyncState = { token, versions, capturedAt: Date.now() };
}

export function consumeInitialSyncVersions(token: string): SyncVersions | null {
  if (!initialBootstrapSyncState) return null;
  const isFresh = Date.now() - initialBootstrapSyncState.capturedAt < 60_000;
  if (initialBootstrapSyncState.token === token && isFresh) {
    const versions = initialBootstrapSyncState.versions;
    initialBootstrapSyncState = null;
    return versions;
  }
  return null;
}

export function isSyncVersionsPayload(raw: unknown): raw is SyncVersions {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return SYNC_DOMAINS.every((domain) => typeof obj[domain] === 'string');
}

/**
 * Compara o snapshot anterior de versões por domínio com o snapshot recém-recebido do servidor.
 * Retorna apenas os domínios que sofreram alteração.
 * Na primeira captura (previous === null), retorna lista vazia para evitar refetches redundantes no mount.
 */
export function diffSyncVersions(
  previous: SyncVersions | null,
  next: SyncVersions
): SyncDomain[] {
  if (!previous) return [];
  const changed: SyncDomain[] = [];
  for (const domain of SYNC_DOMAINS) {
    if (previous[domain] !== next[domain]) {
      changed.push(domain);
    }
  }
  return changed;
}

export async function fetchSyncVersions(token: string): Promise<FetchSyncResult> {
  if (!token || token === 'local-offline-mode') {
    return { status: 'error' };
  }

  try {
    const res = await fetch('/api/sync', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (res.status === 401 || res.status === 403) {
      return { status: 'unauthorized' };
    }
    if (res.status === 429) {
      return { status: 'rate_limited' };
    }
    if (!res.ok) {
      return { status: 'error' };
    }

    const data = (await res.json()) as { versions?: unknown; serverTime?: unknown };
    if (!isSyncVersionsPayload(data?.versions)) {
      return { status: 'error' };
    }

    return {
      status: 'ok',
      versions: data.versions,
      serverTime: typeof data.serverTime === 'number' ? data.serverTime : Date.now(),
    };
  } catch {
    return { status: 'error' };
  }
}
