export type TransactionCategory = 
  | 'alimentacao' 
  | 'transporte' 
  | 'moradia' 
  | 'lazer' 
  | 'saude' 
  | 'educacao' 
  | 'outros';

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: TransactionCategory;
  type: TransactionType;
  totalInstallments?: number;
  currentInstallment?: number;
  totalAmount?: number;
  isFixed?: boolean;
  originalDate?: string;
  originalCurrentInstallment?: number;
  isPaid?: boolean;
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
