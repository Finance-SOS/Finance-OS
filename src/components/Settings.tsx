import { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, UserProfile } from '../types';

import {
  SettingsTab,
  ICON_OPTIONS,
  COLOR_PALETTE_GROUPS,
  ACCOUNT_SUGGESTIONS,
} from './settings/settingsConstants';
import { useSettingsController } from './settings/useSettingsController';
import { SettingsHeader, SettingsStatusBanners } from './settings/SettingsHeader';
import {
  buildSettingsNavSections,
  SettingsMobileNav,
  SettingsSidebar,
} from './settings/SettingsSidebar';
import { SettingsModals } from './settings/SettingsModals';
import { AparenciaTab } from './settings/tabs/AparenciaTab';
import { CategoriasTab } from './settings/tabs/CategoriasTab';
import { ContasTab } from './settings/tabs/ContasTab';
import { OrcamentosTab } from './settings/tabs/OrcamentosTab';
import { SegurancaTab } from './settings/tabs/SegurancaTab';
import { DadosTab } from './settings/tabs/DadosTab';
import { PerfilTab } from './settings/tabs/PerfilTab';

// Re-exports for backwards compatibility
export { ICON_OPTIONS, COLOR_PALETTE_GROUPS, ACCOUNT_SUGGESTIONS };
export type { SettingsTab };

interface SettingsProps {
  transactions?: Transaction[];
  filteredTransactions?: Transaction[];
  onLogout?: () => void;
  currentUser?: UserProfile | null;
  onUpdateUser?: (updatedUser: UserProfile) => void;
  initialTab?: SettingsTab;
  onTabChange?: (tab: SettingsTab) => void;
  onOpenPublicPage?: (page: import('../lib/adsense').PublicPageSlug) => void;
}

export function Settings({
  transactions = [],
  filteredTransactions = [],
  onLogout,
  currentUser: propCurrentUser,
  onUpdateUser,
  initialTab = 'perfil',
  onTabChange,
  onOpenPublicPage,
}: SettingsProps) {
  const {
    preferences,
    updatePreferences,
    activeTab,
    setActiveTab,
    editingCats,
    editingAccs,
    categorySearch,
    setCategorySearch,
    iconPickerCatId,
    setIconPickerCatId,
    colorPickerCatId,
    setColorPickerCatId,
    budgets,
    syncStatus,
    statusMessage,
    showResetConfirm,
    setShowResetConfirm,
    showLogoutConfirm,
    setShowLogoutConfirm,
    fileInputRef,
    editingProfile,
    handleProfileChange,
    sessionInfo,
    currentUser,
    confirmTerminateSession,
    handleTerminateSession,
    currentMonthSpent,
    budgetSummary,
    addCategory,
    removeCategory,
    updateCategory,
    updateCategoryKeywords,
    addAccount,
    removeAccount,
    updateAccount,
    updateBudget,
    handleImportFile,
    handleResetWorkspace,
    filteredCats,
    allAvailableCategoryKeys,
    selectedCategoryForColor,
    selectedCategoryForIcon,
    lastSyncedTimeLabel,
    retryPendingSync,
  } = useSettingsController({
    transactions,
    filteredTransactions,
    onLogout,
    propCurrentUser,
    onUpdateUser,
    initialTab,
    onTabChange,
  });

  const navSections = useMemo(
    () => buildSettingsNavSections(editingCats.length, editingAccs.length),
    [editingCats.length, editingAccs.length]
  );

  return (
    <div className="flex flex-col gap-4 sm:gap-6 w-full max-w-6xl mx-auto pb-8 sm:pb-16 animate-in fade-in slide-in-from-bottom-2 relative antialiased">
      {/* Top Banner Header */}
      <SettingsHeader
        syncStatus={syncStatus}
        lastSyncedTimeLabel={lastSyncedTimeLabel}
        onRetrySync={retryPendingSync}
      />

      {/* MOBILE / TABLET HORIZONTAL PILL NAVIGATION (< lg) */}
      <SettingsMobileNav
        sections={navSections}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Main Two-Column Layout (Sidebar + Content) */}
      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
        {/* SIDEBAR NAVIGATION (Desktop lg+) */}
        <SettingsSidebar
          sections={navSections}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          currentUser={currentUser}
          onTerminateSession={handleTerminateSession}
        />

        {/* RIGHT MAIN CONTENT AREA */}
        <div className="space-y-6 min-w-0">
          <SettingsStatusBanners
            syncStatus={syncStatus}
            statusMessage={statusMessage}
            onRetrySync={retryPendingSync}
          />
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.99 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="space-y-6"
            >
              {activeTab === 'perfil' && (
                <PerfilTab
                  currentUser={currentUser}
                  profileData={editingProfile}
                  onProfileChange={handleProfileChange}
                />
              )}

              {activeTab === 'aparencia' && (
                <AparenciaTab
                  preferences={preferences}
                  updatePreferences={updatePreferences}
                />
              )}

              {activeTab === 'categorias' && (
                <CategoriasTab
                  categories={editingCats}
                  filteredCategories={filteredCats}
                  search={categorySearch}
                  onSearchChange={setCategorySearch}
                  onAddCategory={addCategory}
                  onRemoveCategory={removeCategory}
                  onUpdateCategory={updateCategory}
                  onUpdateCategoryKeywords={updateCategoryKeywords}
                  onOpenColorPicker={setColorPickerCatId}
                  onOpenIconPicker={setIconPickerCatId}
                />
              )}

              {activeTab === 'contas' && (
                <ContasTab
                  accounts={editingAccs}
                  onAddAccount={addAccount}
                  onRemoveAccount={removeAccount}
                  onUpdateAccount={updateAccount}
                />
              )}

              {activeTab === 'orcamentos' && (
                <OrcamentosTab
                  budgets={budgets}
                  onUpdateBudget={updateBudget}
                  currentMonthSpent={currentMonthSpent}
                  budgetSummary={budgetSummary}
                  allCategoryKeys={allAvailableCategoryKeys}
                  categories={editingCats}
                />
              )}

              {activeTab === 'seguranca' && (
                <SegurancaTab
                  sessionInfo={sessionInfo}
                  currentUser={currentUser}
                  preferences={preferences}
                  updatePreferences={updatePreferences}
                  onTerminateSession={handleTerminateSession}
                  onForceLogoutAll={onLogout}
                />
              )}

              {activeTab === 'dados' && (
                <DadosTab
                  onImportFile={handleImportFile}
                  onResetWorkspace={handleResetWorkspace}
                  showResetConfirm={showResetConfirm}
                  setShowResetConfirm={setShowResetConfirm}
                  fileInputRef={fileInputRef}
                  onAccountDeleted={onLogout}
                  onOpenPublicPage={onOpenPublicPage}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <SettingsModals
        showLogoutConfirm={showLogoutConfirm}
        onCloseLogoutConfirm={() => setShowLogoutConfirm(false)}
        onConfirmTerminateSession={confirmTerminateSession}
        iconPickerCatId={iconPickerCatId}
        selectedCategoryForIcon={selectedCategoryForIcon}
        onCloseIconPicker={() => setIconPickerCatId(null)}
        colorPickerCatId={colorPickerCatId}
        selectedCategoryForColor={selectedCategoryForColor}
        onCloseColorPicker={() => setColorPickerCatId(null)}
        onUpdateCategory={updateCategory}
      />
    </div>
  );
}
