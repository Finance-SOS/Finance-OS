export { getCurrentUserId } from './session';

export type {
  CustomCategory,
  CustomAccount,
  SettingsSyncPhase,
  SettingsSyncStatus,
  DirtyTable,
  AppPreferences,
} from './settings/types';

export {
  getDirtyTables,
  hasDirtySettings,
  getSettingsSyncStatus,
  useSettingsSyncStatus,
  markSettingDirty,
  clearSettingDirty,
  isSettingDirty,
} from './settings/syncStatus';

export {
  getUserStorageKey,
  invalidateSettingsCache,
  getCategories,
  saveCategories,
  getAccounts,
  saveAccounts,
  getBudgets,
  saveBudgets,
  useSettings,
  resolveCategoryKey,
  getCategoryBudget,
  getCategoryLabel,
  getCategoryColor,
  getAccountLabel,
} from './settings/storage';

export {
  DEFAULT_PREFERENCES,
  sanitizePreferences,
  getPreferences,
  savePreferences,
  triggerThemeTransition,
  applyPreferences,
  usePreferences,
} from './settings/preferences';

export {
  exportCategoriesToDatabase,
  fetchCategoriesFromDatabase,
  exportAccountsToDatabase,
  fetchAccountsFromDatabase,
  exportBudgetsToDatabase,
  fetchBudgetsFromDatabase,
  exportPreferencesToDatabase,
  fetchPreferencesFromDatabase,
  exportAllToDatabase,
  syncAllFromDatabase,
  flushPendingSettingsSync,
} from './settings/api';

export {
  exportBackupData,
  importBackupData,
} from './settings/backup';

export {
  updateUserProfile,
  saveProfileAuto,
  fetchUserProfileFromDatabase,
} from './settings/profile';
