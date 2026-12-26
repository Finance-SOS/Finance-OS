export interface CustomCategory {
  id: string;
  label: string;
  color: string;
  icon?: string;
  keywords?: string[];
}

export interface CustomAccount {
  id: string;
  label: string;
  color?: string;
  type?: string;
  institution?: string;
}

export type SettingsSyncPhase = 'idle' | 'saving' | 'synced' | 'error' | 'offline';

export interface SettingsSyncStatus {
  phase: SettingsSyncPhase;
  pendingCount: number;
  lastSyncedAt: number | null;
  error: string | null;
}

export type DirtyTable = 'categories' | 'accounts' | 'budgets' | 'preferences' | 'profile';

export const ALL_DIRTY_TABLES: DirtyTable[] = ['categories', 'accounts', 'budgets', 'preferences', 'profile'];

export const SETTINGS_STORAGE_PREFIXES = ['customCategories', 'customAccounts', 'user_budgets', 'user_data'] as const;

export type AutoPostponeOverdueMode = 'off' | 'month_turn' | 'after_days';
export type CashBalanceMode = 'auto' | 'manual';

export interface AppPreferences {
  currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
  privacyMode: boolean;
  accentTheme: string;
  animatedBg: boolean;
  reminderDays: number;
  autoPostponeOverdue: AutoPostponeOverdueMode;
  autoPostponeAfterDays: number;
  sessionTimeoutMinutes: number;
  sessionWarningSeconds: number;
  maxSessionHours: number;
  cashBalanceAdjustment: number;
  cashBalanceMode: CashBalanceMode;
  manualCashBalance: number;
  onboardingCompleted: boolean;
}
