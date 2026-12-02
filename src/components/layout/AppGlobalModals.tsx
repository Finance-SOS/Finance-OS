import { Suspense } from 'react';
import type { PublicPageSlug } from '../../lib/adsense';
import type { AppToastState } from '../../hooks/useAppToast';
import type { Transaction } from '../../types';
import { lazyWithRetry } from '../../lib/chunkRecovery';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { InactivityWarningModal } from '../InactivityWarningModal';
import { CookieConsentBanner } from '../ui/CookieConsentBanner';
import { AppToast } from './AppToast';

const NewTransactionModal = lazyWithRetry(() =>
  import('../NewTransactionModal').then((m) => ({ default: m.NewTransactionModal }))
);
const CalculatorWidget = lazyWithRetry(() =>
  import('../Calculator').then((m) => ({ default: m.CalculatorWidget }))
);
const NotesWidget = lazyWithRetry(() =>
  import('../NotesWidget').then((m) => ({ default: m.NotesWidget }))
);

interface AppGlobalModalsProps {
  isModalOpen: boolean;
  modalInitialType: 'expense' | 'income';
  transactions: Transaction[];
  onCloseModal: () => void;
  onSaveTransaction: (tx: Transaction) => void;
  showWarningModal: boolean;
  countdownSeconds: number;
  totalWarningSeconds: number;
  onExtendSession: () => void;
  onForceLogout: () => void;
  toast: AppToastState | null;
  onDismissToast: () => void;
  isNotesOpen: boolean;
  onCloseNotes: () => void;
  isCalculatorOpen: boolean;
  onCloseCalculator: () => void;
  onNavigatePublicPage: (page: PublicPageSlug | null) => void;
}

export function AppGlobalModals({
  isModalOpen,
  modalInitialType,
  transactions,
  onCloseModal,
  onSaveTransaction,
  showWarningModal,
  countdownSeconds,
  totalWarningSeconds,
  onExtendSession,
  onForceLogout,
  toast,
  onDismissToast,
  isNotesOpen,
  onCloseNotes,
  isCalculatorOpen,
  onCloseCalculator,
  onNavigatePublicPage,
}: AppGlobalModalsProps) {
  return (
    <>
      {isModalOpen && (
        <ErrorBoundary fallbackTitle="Erro no formulário de lançamento">
          <Suspense fallback={null}>
            <NewTransactionModal
              isOpen={isModalOpen}
              onClose={onCloseModal}
              onSave={onSaveTransaction}
              initialType={modalInitialType}
              transactions={transactions}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      <InactivityWarningModal
        isOpen={showWarningModal}
        countdownSeconds={countdownSeconds}
        totalWarningSeconds={totalWarningSeconds}
        onExtend={onExtendSession}
        onLogout={onForceLogout}
      />

      <AppToast toast={toast} onDismiss={onDismissToast} />

      {isNotesOpen && (
        <Suspense fallback={null}>
          <NotesWidget isOpen={isNotesOpen} onClose={onCloseNotes} hideFab />
        </Suspense>
      )}

      {isCalculatorOpen && (
        <Suspense fallback={null}>
          <CalculatorWidget isOpen={isCalculatorOpen} onClose={onCloseCalculator} hideFab />
        </Suspense>
      )}

      <CookieConsentBanner onOpenPublicPage={onNavigatePublicPage} />
    </>
  );
}
