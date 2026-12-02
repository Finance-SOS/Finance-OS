import { Transaction } from '../types';
import { normalizeServerTransaction } from './transactionOccurrences';

export interface FetchJsonResult {
  response: Response;
  bodyText: string;
  parsedBody: unknown;
}

export interface TransactionsApiClient {
  fetchJson: (input: RequestInfo | URL, init?: RequestInit) => Promise<FetchJsonResult>;
  createTransaction: (
    tx: Omit<Transaction, 'id'> & { id?: string },
    isIncome: boolean
  ) => Promise<FetchJsonResult>;
  updateTransaction: (
    id: string,
    payload: Partial<Transaction>,
    isIncome: boolean
  ) => Promise<FetchJsonResult>;
  deleteTransaction: (id: string, isIncome: boolean) => Promise<FetchJsonResult>;
  bulkDeleteTransactions: (ids: string[], isIncome: boolean) => Promise<FetchJsonResult>;
  bulkUpdateTransactions: (
    ids: string[],
    updates: Partial<Transaction>,
    isIncome: boolean
  ) => Promise<FetchJsonResult>;
  bulkCreateExpenses: (items: Array<Omit<Transaction, 'id'>>) => Promise<FetchJsonResult>;
}

export interface FetchTransactionListsResult {
  unauthorized: boolean;
  rateLimited: boolean;
  anyOk: boolean;
  expenses?: Transaction[];
  incomes?: Transaction[];
}

export function getTransactionEndpoint(isIncome: boolean): '/api/incomes' | '/api/transactions' {
  return isIncome ? '/api/incomes' : '/api/transactions';
}

export function getBulkTransactionEndpoint(
  isIncome: boolean
): '/api/incomes/bulk' | '/api/transactions/bulk' {
  return isIncome ? '/api/incomes/bulk' : '/api/transactions/bulk';
}

export function isAuthErrorStatus(status: number | undefined): boolean {
  return status === 401 || status === 403;
}

export function formatApiErrorSnippet(bodyText: string): string {
  return bodyText.slice(0, 180).replace(/\s+/g, ' ').trim();
}

export function extractApiErrorMessage(response: Response, parsedBody: unknown): string {
  return typeof parsedBody === 'object' && parsedBody !== null && 'error' in parsedBody
    ? String((parsedBody as { error?: string }).error)
    : `HTTP ${response.status}`;
}

export async function fetchWith503Retry(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const doFetch = () =>
    fetch(input, {
      cache: 'no-store',
      ...init,
    });

  let response = await doFetch();
  // 503 indica falha transitória antes de qualquer escrita (cold start / reconexão do MongoDB): tenta 1x novamente
  if (response.status === 503) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    response = await doFetch();
  }
  return response;
}

export function createTransactionsApiClient(options: {
  token: string | null;
  onUnauthorized: () => void;
}): TransactionsApiClient {
  const { token, onUnauthorized } = options;

  const fetchJson = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<FetchJsonResult> => {
    const headers: Record<string, string> = {
      ...(init?.headers as Record<string, string>),
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetchWith503Retry(input, {
      ...init,
      headers,
    });

    if (isAuthErrorStatus(response.status)) {
      onUnauthorized();
    }

    const contentType = response.headers.get('content-type') || '';
    const bodyText = await response.text();
    let parsedBody: unknown = bodyText;
    if (contentType.includes('application/json') && bodyText) {
      try {
        parsedBody = JSON.parse(bodyText);
      } catch {
        parsedBody = bodyText;
      }
    }

    return { response, bodyText, parsedBody };
  };

  return {
    fetchJson,
    createTransaction: (tx, isIncome) =>
      fetchJson(getTransactionEndpoint(isIncome), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tx),
      }),
    updateTransaction: (id, payload, isIncome) =>
      fetchJson(`${getTransactionEndpoint(isIncome)}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    deleteTransaction: (id, isIncome) =>
      fetchJson(`${getTransactionEndpoint(isIncome)}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    bulkDeleteTransactions: (ids, isIncome) =>
      fetchJson(getBulkTransactionEndpoint(isIncome), {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      }),
    bulkUpdateTransactions: (ids, updates, isIncome) =>
      fetchJson(getBulkTransactionEndpoint(isIncome), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, updates }),
      }),
    bulkCreateExpenses: (items) =>
      fetchJson('/api/transactions/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      }),
  };
}

export async function fetchTransactionsAndIncomes(options: {
  token: string;
  fetchExpenses: boolean;
  fetchIncomes: boolean;
}): Promise<FetchTransactionListsResult> {
  const { token, fetchExpenses, fetchIncomes } = options;
  const authHeaders = { Authorization: `Bearer ${token}` };

  const [incRes, txRes] = await Promise.all([
    fetchIncomes
      ? fetchWith503Retry('/api/incomes', { headers: authHeaders })
      : Promise.resolve(null),
    fetchExpenses
      ? fetchWith503Retry('/api/transactions', { headers: authHeaders })
      : Promise.resolve(null),
  ]);

  if (isAuthErrorStatus(txRes?.status) || isAuthErrorStatus(incRes?.status)) {
    return { unauthorized: true, rateLimited: false, anyOk: false };
  }

  if (txRes?.status === 429 || incRes?.status === 429) {
    console.warn('API rate limit hit (429). Aguarde alguns instantes.');
    return { unauthorized: false, rateLimited: true, anyOk: false };
  }

  const [txText, incText] = await Promise.all([
    txRes ? txRes.text() : Promise.resolve(''),
    incRes ? incRes.text() : Promise.resolve(''),
  ]);

  const anyOk = Boolean((txRes && txRes.ok) || (incRes && incRes.ok));
  if (!anyOk) {
    return { unauthorized: false, rateLimited: false, anyOk: false };
  }

  let expenses: Transaction[] | undefined;
  let incomes: Transaction[] | undefined;

  if (txRes?.ok) {
    try {
      const data = JSON.parse(txText);
      if (Array.isArray(data)) {
        expenses = data
          .filter((d: Record<string, unknown>) => d.type !== 'income')
          .map((d: Record<string, unknown>) => normalizeServerTransaction(d, 'expense'));
      }
    } catch {
      console.error('Failed to parse transactions JSON:', txText.slice(0, 200));
    }
  }

  if (incRes?.ok) {
    try {
      const data = JSON.parse(incText);
      if (Array.isArray(data)) {
        incomes = data.map((d: Record<string, unknown>) =>
          normalizeServerTransaction(d, 'income')
        );
      }
    } catch {
      console.error('Failed to parse incomes JSON:', incText.slice(0, 200));
    }
  }

  return { unauthorized: false, rateLimited: false, anyOk: true, expenses, incomes };
}
