import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  clearOfflineQueue,
  enqueueOfflineMutation,
  flushOfflineQueue,
  getOfflineQueue,
  getOfflineQueueCount,
} from '../offlineQueue';
import { clearSession } from '../session';
import type { Transaction } from '../../types';

const memoryStorage = new Map<string, string>();

const mockLocalStorage = {
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, String(value));
  },
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  clear: () => {
    memoryStorage.clear();
  },
};

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx_local_1',
    description: 'Supermercado',
    amount: 120,
    type: 'expense',
    category: 'alimentacao',
    date: '2026-12-03',
    isFixed: false,
    isPaid: false,
    ...overrides,
  };
}

describe('offlineQueue', () => {
  beforeEach(() => {
    memoryStorage.clear();
    vi.stubGlobal('localStorage', mockLocalStorage);
    vi.stubGlobal('window', {
      dispatchEvent: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('navigator', { onLine: true });
    clearOfflineQueue();
  });

  it('enfileira criação e mescla update subsequente no mesmo item ainda não enviado', () => {
    const tx = makeTx({ id: 'tx_1', amount: 100 });
    enqueueOfflineMutation({ kind: 'create', txType: 'expense', payload: tx, targetId: tx.id });
    enqueueOfflineMutation({
      kind: 'update',
      txType: 'expense',
      payload: { ...tx, amount: 150, isPaid: true },
      targetId: tx.id,
    });

    const queue = getOfflineQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].kind).toBe('create');
    expect(queue[0].payload.amount).toBe(150);
    expect(queue[0].payload.isPaid).toBe(true);
  });

  it('cancela criação pendente quando o mesmo item é excluído offline', () => {
    const tx = makeTx({ id: 'tx_2' });
    enqueueOfflineMutation({ kind: 'create', txType: 'expense', payload: tx, targetId: tx.id });
    enqueueOfflineMutation({ kind: 'delete', txType: 'expense', payload: tx, targetId: tx.id });

    expect(getOfflineQueueCount()).toBe(0);
  });

  it('consolida múltiplos updates no mesmo registro mantendo apenas o mais recente', () => {
    const tx = makeTx({ id: '65f0a1b2c3d4e5f6a7b8c9a1', amount: 50 });
    enqueueOfflineMutation({ kind: 'update', txType: 'expense', payload: tx, targetId: tx.id });
    enqueueOfflineMutation({
      kind: 'update',
      txType: 'expense',
      payload: { ...tx, amount: 75 },
      targetId: tx.id,
    });

    const queue = getOfflineQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].kind).toBe('update');
    expect(queue[0].payload.amount).toBe(75);
  });

  it('reproduz mutações pendentes no flush e limpa itens sincronizados', async () => {
    const tx = makeTx({ id: 'tx_flush_1', description: 'Farmácia' });
    enqueueOfflineMutation({ kind: 'create', txType: 'expense', payload: tx, targetId: tx.id });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ...tx, id: '65f0a1b2c3d4e5f6a7b8c9ff' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await flushOfflineQueue('valid-token');
    expect(res).toEqual({ synced: 1, failed: 0, remaining: 0 });
    expect(getOfflineQueueCount()).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('mantém itens na fila quando o flush falha por erro de rede', async () => {
    const tx = makeTx({ id: 'tx_flush_2' });
    enqueueOfflineMutation({ kind: 'create', txType: 'expense', payload: tx, targetId: tx.id });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const res = await flushOfflineQueue('valid-token');
    expect(res.synced).toBe(0);
    expect(res.remaining).toBe(1);
    expect(getOfflineQueueCount()).toBe(1);
  });

  it('limpa a fila offline ao encerrar a sessão (clearSession) mesmo sem user_data', () => {
    const tx = makeTx({ id: 'tx_logout_1' });
    enqueueOfflineMutation({ kind: 'create', txType: 'expense', payload: tx, targetId: tx.id });
    expect(getOfflineQueueCount()).toBe(1);

    clearSession('manual');
    expect(getOfflineQueueCount()).toBe(0);
  });
});
