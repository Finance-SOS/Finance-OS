export type TransactionCategory = 
  | 'alimentacao' 
  | 'transporte' 
  | 'moradia' 
  | 'lazer' 
  | 'saude' 
  | 'educacao' 
  | 'outros';

export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'dinheiro' | 'pix' | 'cartao_credito' | 'cartao_debito' | 'transferencia';

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: string; // Changed to string to allow custom categories
  type: TransactionType;
  totalInstallments?: number;
  currentInstallment?: number;
  totalAmount?: number;
  isFixed?: boolean;
  originalDate?: string;
  originalCurrentInstallment?: number;
  isPaid?: boolean;
  attachment?: string; // Link for receipt or extra notes
  account?: PaymentMethod | string; // Payment method or account used
  recurrence?: string;
  group?: string; // Pasta ou grupo para agrupar faturas (ex: "Viagem", "Reforma")
}

export interface MonthlyChartData {
  month: string;
  receitas: number;
  despesas: number;
}

export interface CategoryChartData {
  name: string;
  value: number;
}

export interface Budget {
  category: TransactionCategory;
  limit: number;
}

export interface UserProfile {
  id?: string;
  email: string;
  name?: string;
  avatar?: string;
  phone?: string;
  bio?: string;
  occupation?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type NoteColor = 'amber' | 'emerald' | 'indigo' | 'rose' | 'purple' | 'slate';

export interface FinancialNote {
  id: string;
  title: string;
  content: string;
  color?: NoteColor;
  pinned?: boolean;
  category?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PurchasePriority = 'high' | 'medium' | 'low';
export type PurchaseStatus = 'planned' | 'postponed' | 'purchased';

export interface FuturePurchase {
  id: string;
  title: string;
  amount: number;
  installments: number;
  targetDate: string;
  category: string;
  account?: PaymentMethod | string;
  priority: PurchasePriority;
  status: PurchaseStatus;
  includeInSimulation: boolean;
  notes?: string;
  link?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavingsBlock {
  index: number;
  amount: number;
  saved: boolean;
  savedAt?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  description?: string;
  templateId?: string;
  color: string;
  icon?: string;
  targetAmount: number;
  blocks: SavingsBlock[];
  createdAt?: string;
  updatedAt?: string;
}
