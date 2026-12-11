import { SavingsBlock, SavingsGoal } from '../types';
import { getCurrentUserId, notifySessionExpired } from './session';

export interface SavingsTemplate {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  color: string;
  blockCount: number;
  targetAmount: number;
  minBlock: number;
  maxBlock: number;
  generateBlocks: () => SavingsBlock[];
}

export const GOAL_COLORS = [
  { id: '#10b981', label: 'Esmeralda' },
  { id: '#6366f1', label: 'Índigo' },
  { id: '#0ea5e9', label: 'Azul Céu' },
  { id: '#8b5cf6', label: 'Violeta' },
  { id: '#f59e0b', label: 'Âmbar' },
  { id: '#ec4899', label: 'Rosa' },
  { id: '#14b8a6', label: 'Turquesa' },
  { id: '#ef4444', label: 'Coral' },
];

function createBlocksFromAmounts(amounts: number[]): SavingsBlock[] {
  return amounts.map((amount, idx) => ({
    index: idx + 1,
    amount: Number(amount.toFixed(2)),
    saved: false,
  }));
}

export const SAVINGS_TEMPLATES: SavingsTemplate[] = [
  {
    id: 'meta-1000',
    title: 'Meta R$ 1.000 Rápida',
    subtitle: '25 depósitos de R$ 10 a R$ 85',
    description: 'Ideal para começar o hábito de poupar com depósitos acessíveis e resultados rápidos.',
    badge: 'Iniciante',
    color: '#10b981',
    blockCount: 25,
    targetAmount: 1000,
    minBlock: 10,
    maxBlock: 85,
    generateBlocks: () =>
      createBlocksFromAmounts([
        10, 15, 20, 20, 25,
        25, 30, 30, 30, 35,
        35, 40, 40, 40, 45,
        45, 45, 50, 50, 50,
        55, 55, 60, 65, 85,
      ]),
  },
  {
    id: '52-semanas',
    title: 'Desafio das 52 Semanas',
    subtitle: '52 depósitos de R$ 1 até R$ 52',
    description: 'O clássico desafio anual: guarde um valor crescente por semana e acumule R$ 1.378 em 1 ano.',
    badge: 'Clássico',
    color: '#6366f1',
    blockCount: 52,
    targetAmount: 1378,
    minBlock: 1,
    maxBlock: 52,
    generateBlocks: () =>
      createBlocksFromAmounts(Array.from({ length: 52 }, (_, i) => i + 1)),
  },
  {
    id: 'meta-5000',
    title: 'Reserva de R$ 5.000',
    subtitle: '50 depósitos de R$ 20 a R$ 200',
    description: 'Tabela equilibrada para montar sua reserva de emergência ou planejar uma viagem especial.',
    badge: 'Popular',
    color: '#0ea5e9',
    blockCount: 50,
    targetAmount: 5000,
    minBlock: 20,
    maxBlock: 200,
    generateBlocks: () => {
      const base = [20, 40, 50, 60, 80, 100, 120, 150, 180, 200];
      const amounts: number[] = [];
      for (const val of base) {
        for (let r = 0; r < 5; r++) amounts.push(val);
      }
      return createBlocksFromAmounts(amounts);
    },
  },
  {
    id: '100-envelopes',
    title: 'Desafio dos 100 Envelopes',
    subtitle: '100 depósitos de R$ 1 até R$ 100',
    description: 'O desafio viral dos 100 envelopes: escolha qualquer número disponível e junte R$ 5.050!',
    badge: 'Mais Famoso',
    color: '#8b5cf6',
    blockCount: 100,
    targetAmount: 5050,
    minBlock: 1,
    maxBlock: 100,
    generateBlocks: () =>
      createBlocksFromAmounts(Array.from({ length: 100 }, (_, i) => i + 1)),
  },
  {
    id: 'meta-10000',
    title: 'Meta R$ 10.000',
    subtitle: '100 depósitos de R$ 20 a R$ 200',
    description: 'Plano completo de 100 depósitos para grandes objetivos: reserva sólida, troca de carro ou intercâmbio.',
    badge: 'Intermediário',
    color: '#f59e0b',
    blockCount: 100,
    targetAmount: 10000,
    minBlock: 20,
    maxBlock: 200,
    generateBlocks: () => {
      const base = [20, 40, 50, 60, 80, 100, 120, 150, 180, 200];
      const amounts: number[] = [];
      for (const val of base) {
        for (let r = 0; r < 10; r++) amounts.push(val);
      }
      return createBlocksFromAmounts(amounts);
    },
  },
  {
    id: '200-depositos',
    title: 'Desafio dos 200 Depósitos',
    subtitle: '200 depósitos de R$ 1 até R$ 200',
    description: 'Para grandes sonhos: 200 blocos progressivos de R$ 1 a R$ 200 totalizando R$ 20.100.',
    badge: 'Avançado',
    color: '#ec4899',
    blockCount: 200,
    targetAmount: 20100,
    minBlock: 1,
    maxBlock: 200,
    generateBlocks: () =>
      createBlocksFromAmounts(Array.from({ length: 200 }, (_, i) => i + 1)),
  },
];

export type CustomGenerationMode = 'equal' | 'progressive' | 'fixed_value';

/**
 * Gera os blocos de uma tabela personalizada garantindo valores mínimos de 0,01
 * e soma exata em centavos.
 */
export function generateCustomBlocks(options: {
  mode: CustomGenerationMode;
  blockCount: number;
  targetAmount: number;
  fixedBlockAmount: number;
  stepAmount: number;
}): SavingsBlock[] {
  const count = Math.max(2, Math.min(365, Math.round(options.blockCount) || 20));

  if (options.mode === 'fixed_value') {
    const val = Math.max(0.01, Number(options.fixedBlockAmount) || 50);
    return createBlocksFromAmounts(Array.from({ length: count }, () => val));
  }

  if (options.mode === 'progressive') {
    const step = Math.max(0.01, Number(options.stepAmount) || 5);
    return createBlocksFromAmounts(Array.from({ length: count }, (_, i) => (i + 1) * step));
  }

  // 'equal': trabalha em centavos inteiros para evitar erros de ponto flutuante e blocos R$ 0,00
  const rawTarget = Math.max(count * 0.01, Number(options.targetAmount) || 1000);
  const totalCents = Math.round(rawTarget * 100);
  const baseCents = Math.floor(totalCents / count);
  const remainderCents = totalCents - baseCents * count;

  const amounts = Array.from({ length: count }, (_, idx) => {
    const cents = idx === count - 1 ? baseCents + remainderCents : baseCents;
    return cents / 100;
  });
  return createBlocksFromAmounts(amounts);
}

function getStorageKey(): string {
  const userId = getCurrentUserId();
  return userId ? `savings_goals_${userId}` : 'savings_goals_default';
}

export function getStoredSavingsGoals(): SavingsGoal[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Failed to parse savings goals from storage', error);
    return [];
  }
}

export function saveStoredSavingsGoals(goals: SavingsGoal[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(goals));
    window.dispatchEvent(new CustomEvent('savings-goals-updated', { detail: goals }));
  } catch (error) {
    console.error('Failed to save savings goals to storage', error);
  }
}

export async function fetchSavingsGoalsFromDatabase(
  options?: { throwOnError?: boolean }
): Promise<SavingsGoal[]> {
  try {
    const token = localStorage.getItem('token');
    if (!token || token === 'local-offline-mode') return getStoredSavingsGoals();

    const response = await fetch('/api/savings-goals', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (localStorage.getItem('token') !== token) return [];

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      if (options?.throwOnError) throw new Error('Sessão expirada');
      return getStoredSavingsGoals();
    }
    if (!response.ok) {
      if (options?.throwOnError) throw new Error(`HTTP ${response.status}`);
      return getStoredSavingsGoals();
    }

    const data = await response.json();
    if (localStorage.getItem('token') !== token) return [];

    if (Array.isArray(data)) {
      const mapped: SavingsGoal[] = data.map((d: Record<string, unknown>) => ({
        ...(d as unknown as SavingsGoal),
        id: String(d.id || d._id || ''),
        blocks: Array.isArray(d.blocks) ? (d.blocks as SavingsBlock[]) : [],
      }));
      saveStoredSavingsGoals(mapped);
      return mapped;
    }
    return getStoredSavingsGoals();
  } catch (error) {
    if (options?.throwOnError) throw error;
    console.warn('Could not sync savings goals with database, using local cache', error);
    return getStoredSavingsGoals();
  }
}

export async function createSavingsGoalInDatabase(
  goal: Omit<SavingsGoal, 'id'> & { id?: string }
): Promise<SavingsGoal | null> {
  try {
    const token = localStorage.getItem('token');
    if (!token || token === 'local-offline-mode') return null;

    const response = await fetch('/api/savings-goals', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(goal),
    });

    if (localStorage.getItem('token') !== token) return null;

    if (response.status === 401 || response.status === 403) {
      notifySessionExpired();
      return null;
    }
    if (response.ok) {
      const data = (await response.json()) as Record<string, unknown>;
      return {
        ...(data as unknown as SavingsGoal),
        id: String(data.id || data._id || ''),
      };
    }
    return null;
  } catch (error) {
    console.error('Failed to create savings goal in database', error);
    return null;
  }
}

export async function updateSavingsGoalInDatabase(
  id: string,
  updates: Partial<SavingsGoal>,
  options?: { keepalive?: boolean }
): Promise<SavingsGoal | null> {
  try {
    const token = localStorage.getItem('token');
    if (!token || token === 'local-offline-mode') return null;

    const body = JSON.stringify(updates);
    const response = await fetch(`/api/savings-goals/${encodeURIComponent(id)}`, {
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
      return {
        ...(data as unknown as SavingsGoal),
        id: String(data.id || data._id || ''),
      };
    }
    return null;
  } catch (error) {
    console.error('Failed to update savings goal in database', error);
    return null;
  }
}

export async function deleteSavingsGoalFromDatabase(id: string): Promise<boolean> {
  try {
    const token = localStorage.getItem('token');
    if (!token || token === 'local-offline-mode') return true;

    const response = await fetch(`/api/savings-goals/${encodeURIComponent(id)}`, {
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
    console.error('Failed to delete savings goal from database', error);
    return false;
  }
}

export function getGoalStats(goal: SavingsGoal) {
  const blocks = goal.blocks || [];
  const totalBlocks = blocks.length;
  let savedBlocks = 0;
  let savedAmount = 0;
  let totalAmount = 0;

  for (const b of blocks) {
    const amt = Number(b.amount) || 0;
    totalAmount += amt;
    if (b.saved) {
      savedBlocks++;
      savedAmount += amt;
    }
  }

  savedAmount = Number(savedAmount.toFixed(2));
  totalAmount = Number(totalAmount.toFixed(2));

  const target = totalAmount > 0 ? totalAmount : goal.targetAmount || 0;
  const remainingAmount = Number(Math.max(0, target - savedAmount).toFixed(2));
  const percentage = target > 0 ? Math.min(100, (savedAmount / target) * 100) : 0;

  return {
    totalBlocks,
    savedBlocks,
    remainingBlocks: Math.max(0, totalBlocks - savedBlocks),
    savedAmount,
    targetAmount: target,
    remainingAmount,
    percentage,
    isCompleted: totalBlocks > 0 && savedBlocks === totalBlocks,
  };
}
