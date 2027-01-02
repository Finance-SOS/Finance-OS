import { SavingsBlock, SavingsGoal, Transaction } from '../types';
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

// ============================================================================
// Previsão de Alcance, Prazo Desejado e Sugestão Inteligente
// ============================================================================

const DAYS_PER_MONTH = 30.4375;
const MAX_FORECAST_DAYS = 365 * 20;

export interface SavingsFinancialContext {
  averageMonthlyIncome: number;
  averageMonthlyExpense: number;
  monthlySurplus: number;
  activeGoalsCount: number;
  monthsSampled: number;
}

export type ForecastPaceSource = 'deposit_history' | 'monthly_surplus' | 'heuristic';

export type GoalDeadlineStatus =
  | 'completed'
  | 'on_track'
  | 'tight'
  | 'unrealistic'
  | 'overdue'
  | 'no_deadline';

export interface SmartPaceScenario {
  id: 'relaxed' | 'balanced' | 'accelerated';
  label: string;
  badge?: string;
  monthlyAmount: number;
  weeklyAmount: number;
  blocksPerMonth: number;
  suggestedBlocks: SavingsBlock[];
  estimatedMonths: number;
  estimatedDate: string;
  surplusPercent: number | null;
}

export interface SavingsGoalForecast {
  status: GoalDeadlineStatus;
  remainingAmount: number;
  remainingBlocks: number;
  averageBlockAmount: number;
  paceSource: ForecastPaceSource;
  estimatedMonthlyPace: number;
  estimatedMonthsToComplete: number | null;
  estimatedCompletionDate: string | null;
  targetDate: string | null;
  daysUntilTarget: number | null;
  monthsUntilTarget: number | null;
  requiredPerMonth: number | null;
  requiredPerWeek: number | null;
  requiredBlocksPerMonth: number | null;
  deadlineMonthlyBlocks: SavingsBlock[];
  deadlineMonthlyBlocksTotal: number | null;
  gapDaysVsTarget: number | null;
  smartSource: 'surplus' | 'schedule_heuristic';
  recommendedMonthlyContribution: number;
  recommendedWeeklyContribution: number;
  suggestedTargetDate: string;
  suggestedMonths: number;
  scenarios: SmartPaceScenario[];
  recommendedNextBlock: SavingsBlock | null;
  insightMessage: string;
}

export function parseLocalIsoDate(iso?: string | null): Date | null {
  if (!iso || typeof iso !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToLocalDate(base: Date, days: number): string {
  const safeDays = Math.max(0, Math.min(MAX_FORECAST_DAYS, Math.round(days)));
  const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + safeDays);
  return toLocalIsoDate(dt);
}

export function addMonthsToLocalDate(base: Date, months: number): string {
  const safeMonths = Math.max(0, Math.min(240, Math.round(months)));
  const targetMonthIndex = base.getMonth() + safeMonths;
  const year = base.getFullYear() + Math.floor(targetMonthIndex / 12);
  const month = ((targetMonthIndex % 12) + 12) % 12;
  const maxDay = new Date(year, month + 1, 0).getDate();
  const day = Math.min(base.getDate(), maxDay);
  return toLocalIsoDate(new Date(year, month, day));
}

export function formatGoalDateShort(iso?: string | null): string {
  const dt = parseLocalIsoDate(iso);
  if (!dt) return '';
  return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatGoalMonthYear(iso?: string | null): string {
  const dt = parseLocalIsoDate(iso);
  if (!dt) return '';
  const raw = dt.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '');
  return raw.length > 0 ? raw.charAt(0).toUpperCase() + raw.slice(1) : raw;
}

export function formatDurationLabel(months: number | null): string {
  if (months === null || !Number.isFinite(months)) return '—';
  if (months < 1) {
    const weeks = Math.max(1, Math.round(months * 4.345));
    return weeks === 1 ? '~1 semana' : `~${weeks} semanas`;
  }
  const rounded = Math.max(1, Math.round(months));
  if (rounded < 12) {
    return rounded === 1 ? '~1 mês' : `~${rounded} meses`;
  }
  const years = Math.floor(rounded / 12);
  const rem = rounded % 12;
  const yLabel = years === 1 ? '1 ano' : `${years} anos`;
  if (rem === 0) return `~${yLabel}`;
  return `~${yLabel} e ${rem} ${rem === 1 ? 'mês' : 'meses'}`;
}

/**
 * Calcula a capacidade mensal média de economia com base nos últimos 3 meses com movimentação
 * (ou no mês atual como fallback).
 */
export function computeFinancialSurplusContext(options: {
  transactions?: Transaction[];
  currentMonthIncome?: number;
  currentMonthExpense?: number;
  activeGoalsCount?: number;
  referenceDate?: Date;
}): SavingsFinancialContext {
  const now = options.referenceDate || new Date();
  const activeGoalsCount = Math.max(1, options.activeGoalsCount || 1);
  const transactions = options.transactions || [];

  const currentYm = now.getFullYear() * 12 + now.getMonth();
  const monthBuckets = new Map<number, { income: number; expense: number }>();

  for (const tx of transactions) {
    const dt = parseLocalIsoDate(tx.date);
    if (!dt) continue;
    const ym = dt.getFullYear() * 12 + dt.getMonth();
    // Considera os últimos 3 meses até o mês atual (evita distorção por parcelas futuras)
    if (ym > currentYm || ym < currentYm - 2) continue;
    const entry = monthBuckets.get(ym) || { income: 0, expense: 0 };
    const amt = Math.max(0, Number(tx.amount) || 0);
    if (tx.type === 'income') entry.income += amt;
    else entry.expense += amt;
    monthBuckets.set(ym, entry);
  }

  let averageMonthlyIncome = Math.max(0, Number(options.currentMonthIncome) || 0);
  let averageMonthlyExpense = Math.max(0, Number(options.currentMonthExpense) || 0);
  let monthsSampled = averageMonthlyIncome > 0 || averageMonthlyExpense > 0 ? 1 : 0;

  if (monthBuckets.size > 0) {
    let totalInc = 0;
    let totalExp = 0;
    for (const bucket of monthBuckets.values()) {
      totalInc += bucket.income;
      totalExp += bucket.expense;
    }
    const avgInc = totalInc / monthBuckets.size;
    const avgExp = totalExp / monthBuckets.size;
    if (avgInc > 0 || avgExp > 0) {
      averageMonthlyIncome = avgInc;
      averageMonthlyExpense = avgExp;
      monthsSampled = monthBuckets.size;
    }
  }

  const monthlySurplus = Number(Math.max(0, averageMonthlyIncome - averageMonthlyExpense).toFixed(2));

  return {
    averageMonthlyIncome: Number(averageMonthlyIncome.toFixed(2)),
    averageMonthlyExpense: Number(averageMonthlyExpense.toFixed(2)),
    monthlySurplus,
    activeGoalsCount,
    monthsSampled,
  };
}

/**
 * Escolhe uma combinação real de blocos pendentes cuja soma exata se aproxima
 * ao máximo do valor mensal desejado (evitando valores quebrados impossíveis de marcar na tabela).
 */
export function pickPendingBlocksForMonthlyTarget(
  pendingBlocks: SavingsBlock[],
  rawTarget: number,
  options: { minSumExclusive?: number } = {}
): { blocks: SavingsBlock[]; total: number } {
  if (pendingBlocks.length === 0) {
    return { blocks: [], total: 0 };
  }

  const sorted = [...pendingBlocks].sort(
    (a, b) => a.amount - b.amount || a.index - b.index
  );
  const totalRemaining = Number(
    sorted.reduce((sum, b) => sum + b.amount, 0).toFixed(2)
  );
  const minSumExclusive = options.minSumExclusive ?? 0;
  const target = Math.max(sorted[0].amount, Math.min(totalRemaining, rawTarget));

  if (target >= totalRemaining) {
    return { blocks: sorted, total: totalRemaining };
  }

  type Candidate = { blocks: SavingsBlock[]; total: number };
  const candidates: Candidate[] = [];

  const pushCandidate = (blocks: SavingsBlock[]) => {
    if (blocks.length === 0) return;
    const total = Number(blocks.reduce((s, b) => s + b.amount, 0).toFixed(2));
    if (minSumExclusive > 0 && total <= minSumExclusive) return;
    candidates.push({ blocks, total });
  };

  // 1) Melhor bloco único
  for (const b of sorted) {
    pushCandidate([b]);
  }

  // 2) Melhor dupla (two-pointer em O(N) — captura combinações como R$ 120 + R$ 50 = R$ 170)
  let left = 0;
  let right = sorted.length - 1;
  while (left < right) {
    const sum = Number((sorted[left].amount + sorted[right].amount).toFixed(2));
    pushCandidate([sorted[left], sorted[right]]);
    if (sum < target) left++;
    else if (sum > target) right--;
    else break;
  }

  // 3) Melhor trio usando representantes de valores distintos (rápido e exato)
  const uniqueFirstIndices: number[] = [];
  let lastVal = -1;
  for (let i = 0; i < sorted.length - 2; i++) {
    if (sorted[i].amount !== lastVal) {
      uniqueFirstIndices.push(i);
      lastVal = sorted[i].amount;
      if (uniqueFirstIndices.length >= 25) break;
    }
  }
  for (const i of uniqueFirstIndices) {
    let l = i + 1;
    let r = sorted.length - 1;
    while (l < r) {
      const sum = Number(
        (sorted[i].amount + sorted[l].amount + sorted[r].amount).toFixed(2)
      );
      pushCandidate([sorted[i], sorted[l], sorted[r]]);
      if (sum < target) l++;
      else if (sum > target) r--;
      else break;
    }
  }

  // 4) Acúmulo guloso para tabelas com muitos blocos pequenos (ex.: 52 Semanas / blocos fixos baixos)
  const desc = [...sorted].reverse();
  const greedyBlocks: SavingsBlock[] = [];
  let greedySum = 0;
  for (const b of desc) {
    if (greedySum + b.amount <= target * 1.05 || greedyBlocks.length === 0) {
      greedyBlocks.push(b);
      greedySum = Number((greedySum + b.amount).toFixed(2));
      if (greedySum >= target && (minSumExclusive <= 0 || greedySum > minSumExclusive)) {
        break;
      }
    }
  }
  pushCandidate(greedyBlocks);

  // Também testa acúmulo crescente (bom quando minSumExclusive exige somar vários blocos)
  const ascBlocks: SavingsBlock[] = [];
  let ascSum = 0;
  for (const b of sorted) {
    ascBlocks.push(b);
    ascSum = Number((ascSum + b.amount).toFixed(2));
    if (ascSum >= target && (minSumExclusive <= 0 || ascSum > minSumExclusive)) {
      pushCandidate([...ascBlocks]);
      break;
    }
  }

  if (candidates.length === 0) {
    // Fallback: todos os blocos restantes
    return { blocks: sorted, total: totalRemaining };
  }

  candidates.sort((a, b) => {
    const diffA = Math.abs(a.total - target);
    const diffB = Math.abs(b.total - target);
    // Empate técnico (até R$ 0,50): prefere menos blocos e valor mais próximo por baixo
    if (Math.abs(diffA - diffB) <= 0.5) {
      if (a.blocks.length !== b.blocks.length) {
        return a.blocks.length - b.blocks.length;
      }
      const aUnder = a.total <= target ? 0 : 1;
      const bUnder = b.total <= target ? 0 : 1;
      if (aUnder !== bUnder) return aUnder - bUnder;
    }
    return diffA - diffB;
  });

  const best = candidates[0];
  return {
    blocks: [...best.blocks].sort((a, b) => a.index - b.index),
    total: best.total,
  };
}

function buildSmartScenarios(options: {
  remainingAmount: number;
  remainingBlocks: number;
  averageBlockAmount: number;
  pendingBlocks?: SavingsBlock[];
  financialContext: SavingsFinancialContext;
  today: Date;
}): {
  smartSource: 'surplus' | 'schedule_heuristic';
  scenarios: SmartPaceScenario[];
} {
  const {
    remainingAmount,
    remainingBlocks,
    averageBlockAmount,
    pendingBlocks = [],
    financialContext,
    today,
  } = options;
  const hasSurplus = financialContext.monthlySurplus >= 20;
  const activeFactor = Math.max(1, financialContext.activeGoalsCount);
  const surplus = financialContext.monthlySurplus;

  const makeScenario = (
    id: SmartPaceScenario['id'],
    label: string,
    monthlyRaw: number,
    minSumExclusive: number,
    badge?: string
  ): SmartPaceScenario => {
    let monthlyAmount: number;
    let suggestedBlocks: SavingsBlock[] = [];
    let blocksPerMonth: number;

    if (pendingBlocks.length > 0) {
      const picked = pickPendingBlocksForMonthlyTarget(pendingBlocks, monthlyRaw, {
        minSumExclusive,
      });
      monthlyAmount = Number(Math.min(remainingAmount, Math.max(0.01, picked.total)).toFixed(2));
      suggestedBlocks = picked.blocks;
      blocksPerMonth = picked.blocks.length;
    } else {
      monthlyAmount = Number(Math.min(remainingAmount, Math.max(10, monthlyRaw)).toFixed(2));
      blocksPerMonth =
        averageBlockAmount > 0 ? Math.max(1, Math.round(monthlyAmount / averageBlockAmount)) : 1;
    }

    const weeklyAmount = Number(Math.min(remainingAmount, monthlyAmount / 4.345).toFixed(2));
    const estMonths = Number((remainingAmount / monthlyAmount).toFixed(1));
    const estDays = Math.max(7, Math.ceil((remainingAmount / monthlyAmount) * DAYS_PER_MONTH));
    const surplusPercent =
      hasSurplus && surplus > 0 ? Math.min(100, Math.round((monthlyAmount / surplus) * 100)) : null;

    return {
      id,
      label,
      badge,
      monthlyAmount,
      weeklyAmount,
      blocksPerMonth,
      suggestedBlocks,
      estimatedMonths: estMonths,
      estimatedDate: addDaysToLocalDate(today, estDays),
      surplusPercent,
    };
  };

  if (hasSurplus) {
    const balancedRatio = activeFactor === 1 ? 0.35 : Math.min(0.35, 0.65 / activeFactor);
    const relaxedRatio = Math.max(0.12, balancedRatio * 0.6);
    const acceleratedRatio = Math.min(0.75, Math.max(balancedRatio * 1.5, 0.5));

    const relaxed = makeScenario('relaxed', 'Tranquilo', surplus * relaxedRatio, 0);
    const balanced = makeScenario(
      'balanced',
      'Equilibrado',
      surplus * balancedRatio,
      relaxed.monthlyAmount < remainingAmount ? relaxed.monthlyAmount : 0,
      'Recomendado'
    );
    const accelerated = makeScenario(
      'accelerated',
      'Acelerado',
      surplus * acceleratedRatio,
      balanced.monthlyAmount < remainingAmount ? balanced.monthlyAmount : 0
    );

    return {
      smartSource: 'surplus',
      scenarios: [relaxed, balanced, accelerated],
    };
  }

  // Fallback inteligente quando ainda não há receitas/sobra cadastradas:
  // usa o ritmo natural de depósitos da tabela (~2, ~4 ou ~8 blocos/mês)
  const baseUnit =
    averageBlockAmount > 0
      ? averageBlockAmount
      : remainingBlocks > 0
      ? remainingAmount / remainingBlocks
      : Math.max(50, remainingAmount / 12);

  const relaxed = makeScenario('relaxed', 'Tranquilo', baseUnit * 2, 0);
  const balanced = makeScenario(
    'balanced',
    'Equilibrado',
    baseUnit * 4,
    relaxed.monthlyAmount < remainingAmount ? relaxed.monthlyAmount : 0,
    'Recomendado'
  );
  const accelerated = makeScenario(
    'accelerated',
    'Acelerado',
    baseUnit * 8,
    balanced.monthlyAmount < remainingAmount ? balanced.monthlyAmount : 0
  );

  return {
    smartSource: 'schedule_heuristic',
    scenarios: [relaxed, balanced, accelerated],
  };
}

/**
 * Sugere rapidamente uma data alvo e aporte mensal para a prévia de criação no modal.
 */
export function suggestTargetDateForAmount(options: {
  targetAmount: number;
  blockCount: number;
  pendingBlocks?: SavingsBlock[];
  financialContext: SavingsFinancialContext;
  referenceDate?: Date;
}): {
  suggestedDate: string;
  monthlyAmount: number;
  blocksPerMonth: number;
  estimatedMonths: number;
  smartSource: 'surplus' | 'schedule_heuristic';
} {
  const now = options.referenceDate || new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const amount = Math.max(1, Number(options.targetAmount) || 1000);
  const count = Math.max(1, Math.round(options.blockCount) || 20);

  const { smartSource, scenarios } = buildSmartScenarios({
    remainingAmount: amount,
    remainingBlocks: count,
    averageBlockAmount: amount / count,
    pendingBlocks: options.pendingBlocks,
    financialContext: options.financialContext,
    today,
  });
  const balanced = scenarios[1];

  return {
    suggestedDate: balanced.estimatedDate,
    monthlyAmount: balanced.monthlyAmount,
    blocksPerMonth: balanced.blocksPerMonth,
    estimatedMonths: balanced.estimatedMonths,
    smartSource,
  };
}

/**
 * Motor completo de previsão de alcance, análise de prazo desejado e sugestão inteligente.
 */
export function calculateGoalForecast(
  goal: SavingsGoal,
  financialContext: SavingsFinancialContext,
  referenceDate?: Date
): SavingsGoalForecast {
  const now = referenceDate || new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const stats = getGoalStats(goal);
  const pendingBlocks = (goal.blocks || []).filter((b) => !b.saved);
  const averageBlockAmount =
    pendingBlocks.length > 0
      ? Number(
          (
            pendingBlocks.reduce((sum, b) => sum + (Number(b.amount) || 0), 0) /
            pendingBlocks.length
          ).toFixed(2)
        )
      : 0;

  const validTargetDate = parseLocalIsoDate(goal.targetDate) ? goal.targetDate!.slice(0, 10) : null;

  if (stats.isCompleted || stats.remainingAmount <= 0) {
    const todayIso = toLocalIsoDate(today);
    return {
      status: 'completed',
      remainingAmount: 0,
      remainingBlocks: 0,
      averageBlockAmount: 0,
      paceSource: 'deposit_history',
      estimatedMonthlyPace: 0,
      estimatedMonthsToComplete: 0,
      estimatedCompletionDate: todayIso,
      targetDate: validTargetDate,
      daysUntilTarget: validTargetDate
        ? Math.round(
            (parseLocalIsoDate(validTargetDate)!.getTime() - today.getTime()) / 86_400_000
          )
        : null,
      monthsUntilTarget: 0,
      requiredPerMonth: 0,
      requiredPerWeek: 0,
      requiredBlocksPerMonth: 0,
      deadlineMonthlyBlocks: [],
      deadlineMonthlyBlocksTotal: 0,
      gapDaysVsTarget: 0,
      smartSource: financialContext.monthlySurplus >= 20 ? 'surplus' : 'schedule_heuristic',
      recommendedMonthlyContribution: 0,
      recommendedWeeklyContribution: 0,
      suggestedTargetDate: todayIso,
      suggestedMonths: 0,
      scenarios: [],
      recommendedNextBlock: null,
      insightMessage: 'Meta 100% concluída! Você alcançou o objetivo completo desta tabela.',
    };
  }

  const { smartSource, scenarios } = buildSmartScenarios({
    remainingAmount: stats.remainingAmount,
    remainingBlocks: stats.remainingBlocks,
    averageBlockAmount,
    pendingBlocks,
    financialContext,
    today,
  });
  const balanced = scenarios[1];

  // 1) Calcula ritmo real se houver histórico de depósitos em >= 7 dias
  const savedTimestamps: number[] = [];
  for (const b of goal.blocks || []) {
    if (b.saved && b.savedAt) {
      const parsed = new Date(b.savedAt).getTime();
      if (Number.isFinite(parsed)) savedTimestamps.push(parsed);
    }
  }
  const createdTs = goal.createdAt ? new Date(goal.createdAt).getTime() : NaN;
  let earliestActivityTs = savedTimestamps.length > 0 ? Math.min(...savedTimestamps) : NaN;
  if (
    stats.savedBlocks >= 2 &&
    Number.isFinite(createdTs) &&
    (!Number.isFinite(earliestActivityTs) || createdTs < earliestActivityTs)
  ) {
    earliestActivityTs = createdTs;
  }

  const elapsedDays = Number.isFinite(earliestActivityTs)
    ? Math.max(0, (today.getTime() - earliestActivityTs) / 86_400_000)
    : 0;

  let paceSource: ForecastPaceSource =
    smartSource === 'surplus' ? 'monthly_surplus' : 'heuristic';
  let estimatedMonthlyPace = balanced.monthlyAmount;

  if (stats.savedAmount > 0 && elapsedDays >= 7) {
    const actualPace = Number(((stats.savedAmount / elapsedDays) * DAYS_PER_MONTH).toFixed(2));
    if (actualPace >= 1) {
      paceSource = 'deposit_history';
      estimatedMonthlyPace = actualPace;
    }
  }

  const estimatedDays = Math.max(
    1,
    Math.min(
      MAX_FORECAST_DAYS,
      Math.ceil((stats.remainingAmount / Math.max(1, estimatedMonthlyPace)) * DAYS_PER_MONTH)
    )
  );
  const estimatedMonthsToComplete = Number((estimatedDays / DAYS_PER_MONTH).toFixed(1));
  const estimatedCompletionDate = addDaysToLocalDate(today, estimatedDays);

  // 2) Avalia o prazo desejado (targetDate), caso definido
  let daysUntilTarget: number | null = null;
  let monthsUntilTarget: number | null = null;
  let requiredPerMonth: number | null = null;
  let requiredPerWeek: number | null = null;
  let requiredBlocksPerMonth: number | null = null;
  let gapDaysVsTarget: number | null = null;
  let status: GoalDeadlineStatus = 'no_deadline';

  if (validTargetDate) {
    const targetDt = parseLocalIsoDate(validTargetDate)!;
    daysUntilTarget = Math.round((targetDt.getTime() - today.getTime()) / 86_400_000);

    if (daysUntilTarget <= 0) {
      status = 'overdue';
      monthsUntilTarget = 0;
      requiredPerMonth = stats.remainingAmount;
      requiredPerWeek = stats.remainingAmount;
      requiredBlocksPerMonth = stats.remainingBlocks;
      gapDaysVsTarget = estimatedDays - daysUntilTarget;
    } else {
      monthsUntilTarget = Number((daysUntilTarget / DAYS_PER_MONTH).toFixed(1));
      requiredPerMonth =
        daysUntilTarget < 30
          ? stats.remainingAmount
          : Number((stats.remainingAmount / (daysUntilTarget / DAYS_PER_MONTH)).toFixed(2));
      requiredPerWeek =
        daysUntilTarget < 7
          ? stats.remainingAmount
          : Number((stats.remainingAmount / (daysUntilTarget / 7)).toFixed(2));
      requiredBlocksPerMonth =
        averageBlockAmount > 0
          ? Number(Math.max(0.5, requiredPerMonth / averageBlockAmount).toFixed(1))
          : null;
      gapDaysVsTarget = estimatedDays - daysUntilTarget;

      if (financialContext.monthlySurplus >= 20) {
        if (requiredPerMonth > financialContext.monthlySurplus * 0.85) {
          status = 'unrealistic';
        } else if (requiredPerMonth > balanced.monthlyAmount * 1.25) {
          status = 'tight';
        } else {
          status = 'on_track';
        }
      } else if (gapDaysVsTarget <= 7) {
        status = 'on_track';
      } else if (gapDaysVsTarget <= 45) {
        status = 'tight';
      } else {
        status = 'unrealistic';
      }
    }
  }

  // 3) Sugestão do próximo bloco mais aderente ao ritmo ideal (prioriza blocos do plano equilibrado)
  let recommendedNextBlock: SavingsBlock | null = null;
  let deadlineMonthlyBlocks: SavingsBlock[] = [];
  let deadlineMonthlyBlocksTotal: number | null = null;
  if (pendingBlocks.length > 0) {
    if (requiredPerMonth !== null && requiredPerMonth > 0) {
      const deadlineCombo = pickPendingBlocksForMonthlyTarget(pendingBlocks, requiredPerMonth);
      deadlineMonthlyBlocks = deadlineCombo.blocks;
      deadlineMonthlyBlocksTotal = deadlineCombo.total;
      recommendedNextBlock = deadlineCombo.blocks[0] || pendingBlocks[0];
    } else if (balanced.suggestedBlocks.length > 0) {
      recommendedNextBlock = balanced.suggestedBlocks[0];
    } else {
      recommendedNextBlock = pendingBlocks[0];
    }
  }

  // 4) Mensagem inteligente em linguagem natural
  let insightMessage = '';
  if (status === 'overdue') {
    insightMessage = `O prazo definido venceu há ${Math.abs(daysUntilTarget || 0)} dia(s). Você pode aplicar a nova data sugerida (${formatGoalMonthYear(balanced.estimatedDate)}) com 1 clique.`;
  } else if (status === 'on_track') {
    insightMessage =
      gapDaysVsTarget !== null && gapDaysVsTarget < -7
        ? `Excelente! No ritmo estimado você alcança a meta antes do prazo (até ${formatGoalMonthYear(estimatedCompletionDate)}).`
        : `Prazo confortável e compatível com o seu orçamento! Mantenha os depósitos regulares para chegar em ${formatGoalMonthYear(validTargetDate)}.`;
  } else if (status === 'tight') {
    insightMessage =
      smartSource === 'surplus'
        ? `Prazo um pouco apertado para sua sobra mensal. Se preferir mais folga, o plano Equilibrado leva até ${formatGoalMonthYear(balanced.estimatedDate)}.`
        : `Prazo exigente para o ritmo atual. Considere acelerar os depósitos ou estender para ${formatGoalMonthYear(balanced.estimatedDate)}.`;
  } else if (status === 'unrealistic') {
    insightMessage =
      smartSource === 'surplus'
        ? `Esse prazo exige mais do que sua sobra mensal livre atual. Sugestão inteligente: ajustar o prazo para ${formatGoalMonthYear(balanced.estimatedDate)}.`
        : `No ritmo atual a meta será concluída após a data desejada. Sugestão inteligente: alinhar para ${formatGoalMonthYear(balanced.estimatedDate)}.`;
  } else {
    insightMessage =
      smartSource === 'surplus'
        ? `Com base na sua folga mensal, guardar o valor equilibrado conclui esta meta por volta de ${formatGoalMonthYear(balanced.estimatedDate)}.`
        : `Lance suas receitas e faturas para personalizar a sugestão à sua sobra real — no ritmo de 1 depósito/semana, você conclui em ${formatGoalMonthYear(balanced.estimatedDate)}.`;
  }

  return {
    status,
    remainingAmount: stats.remainingAmount,
    remainingBlocks: stats.remainingBlocks,
    averageBlockAmount,
    paceSource,
    estimatedMonthlyPace,
    estimatedMonthsToComplete,
    estimatedCompletionDate,
    targetDate: validTargetDate,
    daysUntilTarget,
    monthsUntilTarget,
    requiredPerMonth,
    requiredPerWeek,
    requiredBlocksPerMonth,
    deadlineMonthlyBlocks,
    deadlineMonthlyBlocksTotal,
    gapDaysVsTarget,
    smartSource,
    recommendedMonthlyContribution: balanced.monthlyAmount,
    recommendedWeeklyContribution: balanced.weeklyAmount,
    suggestedTargetDate: balanced.estimatedDate,
    suggestedMonths: balanced.estimatedMonths,
    scenarios,
    recommendedNextBlock,
    insightMessage,
  };
}
