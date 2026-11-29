import { describe, it, expect } from 'vitest';
import { diffSyncVersions, isSyncVersionsPayload, type SyncVersions } from '../sync';

const BASE_VERSIONS: SyncVersions = {
  transactions: '12:1700000001000:abc',
  incomes: '3:1700000002000:def',
  folders: '2:1700000003000:ghi',
  categories: '10:1700000004000:jkl',
  accounts: '5:1700000005000:mno',
  budgets: '4:1700000006000:pqr',
  preferences: '1700000007000',
  notes: '1:1700000008000:stu',
  futurePurchases: '2:1700000009000:vwx',
  savingsGoals: '1:1700000010000:yz1',
  profile: '1700000011000',
};

describe('sync version diffing', () => {
  it('validates complete SyncVersions payloads', () => {
    expect(isSyncVersionsPayload(BASE_VERSIONS)).toBe(true);
    expect(isSyncVersionsPayload(null)).toBe(false);
    expect(isSyncVersionsPayload({ transactions: '1:0:' })).toBe(false);
    expect(isSyncVersionsPayload({ ...BASE_VERSIONS, profile: 12345 })).toBe(false);
  });

  it('returns empty diff on initial baseline capture (previous === null)', () => {
    expect(diffSyncVersions(null, BASE_VERSIONS)).toEqual([]);
  });

  it('returns empty diff when no domain changed', () => {
    expect(diffSyncVersions(BASE_VERSIONS, { ...BASE_VERSIONS })).toEqual([]);
  });

  it('detects only the exact domains that changed across devices', () => {
    const next: SyncVersions = {
      ...BASE_VERSIONS,
      transactions: '13:1700000099000:newid',
      preferences: '1700000099500',
      savingsGoals: '1:1700000099900:yz1',
    };

    expect(diffSyncVersions(BASE_VERSIONS, next)).toEqual([
      'transactions',
      'preferences',
      'savingsGoals',
    ]);
  });

  it('detects deletions when item count drops even if latest updatedAt stays identical', () => {
    const next: SyncVersions = {
      ...BASE_VERSIONS,
      incomes: '2:1700000002000:def',
    };

    expect(diffSyncVersions(BASE_VERSIONS, next)).toEqual(['incomes']);
  });
});
