import type { Transaction } from '../../types';
import type { DueAlertItem } from '../dateUtils';
import type { CustomAccount, CustomCategory } from '../settings';

export interface BotQuickReply {
  label: string;
  prompt: string;
}

export interface BotMetricItem {
  label: string;
  value: string;
  tone?: 'neutral' | 'positive' | 'negative' | 'warning';
  sublabel?: string;
}

export interface BotTransactionDraft {
  type: 'expense' | 'income';
  description: string;
  amount: number; // Valor da parcela ou valor único
  totalAmount?: number;
  totalInstallments?: number;
  currentInstallment?: number;
  category: string;
  account: string;
  date: string; // YYYY-MM-DD
  isPaid: boolean;
  isFixed?: boolean;
  recurrence?: string;
}

export interface BotSimulationCard {
  verdict: 'comfortable' | 'tight' | 'exceeded' | 'no_income';
  verdictLabel: string;
  totalAmount: number;
  installments: number;
  monthlyImpact: number;
  lowestFreeBalance: number;
  lowestBalanceMonthLabel: string;
  maxCommitmentPct: number;
  description?: string;
}

export interface BotMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  createdAt: string;
  metrics?: BotMetricItem[];
  bullets?: string[];
  draft?: BotTransactionDraft;
  draftStatus?: 'pending' | 'saved' | 'cancelled';
  simulation?: BotSimulationCard;
  quickReplies?: BotQuickReply[];
}

export interface BotContext {
  userName?: string;
  transactions: Transaction[];
  expenses: Transaction[];
  incomes: Transaction[];
  filteredExpenses: Transaction[];
  filteredIncomes: Transaction[];
  currentMonthIncome: number;
  currentMonthExpense: number;
  currentCashBalance: number;
  dashboardBalanceWithCarryover: number;
  selectedMonth: number;
  selectedYear: number;
  upcomingBills: DueAlertItem[];
  upcomingIncomes: DueAlertItem[];
  categories: CustomCategory[];
  accounts: CustomAccount[];
  budgets: Record<string, number>;
  today?: Date;
}

export interface BotResponse {
  text: string;
  metrics?: BotMetricItem[];
  bullets?: string[];
  draft?: BotTransactionDraft;
  simulation?: BotSimulationCard;
  quickReplies?: BotQuickReply[];
}
