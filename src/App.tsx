import { useCallback, Suspense } from 'react';
import { lazyWithRetry } from './lib/chunkRecovery';
import { useNativeAndroid } from './hooks/useNativeAndroid';
import { usePublicLegalRoute } from './hooks/usePublicLegalRoute';
import { useAppToast } from './hooks/useAppToast';
import { useAppTheme } from './hooks/useAppTheme';
import { useAppAuth } from './hooks/useAppAuth';
import { CookieConsentBanner } from './components/ui/CookieConsentBanner';
import { AppLoadingFallback } from './components/layout/AppLoadingFallback';

const Auth = lazyWithRetry(() => import('./components/Auth').then((m) => ({ default: m.Auth })));
const PublicLegalPage = lazyWithRetry(() =>
  import('./components/PublicLegalPage').then((m) => ({ default: m.PublicLegalPage }))
);
const AuthenticatedShell = lazyWithRetry(() =>
  import('./components/layout/AuthenticatedShell').then((m) => ({ default: m.AuthenticatedShell }))
);

const NOOP = () => {};

export default function App() {
  const { publicPage, handleNavigatePublicPage } = usePublicLegalRoute();
  const { toast, showToast, dismissToast } = useAppToast();
  const { isDark, setIsDark, handleToggleDark } = useAppTheme();

  const {
    token,
    user,
    setUser,
    handleLogin,
    handleLogout,
    handleManualLogout,
    handleSessionExpired,
  } = useAppAuth({
    onResetForLogin: NOOP,
    onResetForLogout: NOOP,
  });

  const handleClosePublicPage = useCallback(() => {
    handleNavigatePublicPage(null);
  }, [handleNavigatePublicPage]);

  // Integração nativa leve na tela de Login / Páginas Públicas (quando autenticado, AuthenticatedShell assume)
  useNativeAndroid({
    isDark,
    isAuthenticated: false,
    publicPage,
    onClosePublicPage: handleClosePublicPage,
    currentTab: 'overview',
    onNavigateHome: NOOP,
    isCommandPaletteOpen: false,
    onCloseCommandPalette: NOOP,
    isModalOpen: false,
    onCloseModal: NOOP,
    isBotOpen: false,
    onCloseBot: NOOP,
    isCalculatorOpen: false,
    onCloseCalculator: NOOP,
    isNotesOpen: false,
    onCloseNotes: NOOP,
    onShowToast: showToast,
    disabled: Boolean(token && !publicPage),
  });

  if (publicPage) {
    return (
      <>
        <Suspense fallback={<AppLoadingFallback variant="fullscreen" />}>
          <PublicLegalPage
            page={publicPage}
            onNavigate={handleNavigatePublicPage}
            isDark={isDark}
            onToggleDark={handleToggleDark}
          />
        </Suspense>
        <CookieConsentBanner onOpenPublicPage={handleNavigatePublicPage} />
      </>
    );
  }

  if (!token) {
    return (
      <>
        <Suspense fallback={<AppLoadingFallback variant="fullscreen" />}>
          <Auth
            onLogin={handleLogin}
            isDark={isDark}
            onToggleDark={handleToggleDark}
            onOpenPublicPage={handleNavigatePublicPage}
          />
        </Suspense>
        <CookieConsentBanner onOpenPublicPage={handleNavigatePublicPage} />
      </>
    );
  }

  return (
    <Suspense fallback={<AppLoadingFallback variant="fullscreen" />}>
      <AuthenticatedShell
        key={user?.id || token}
        token={token}
        user={user}
        setUser={setUser}
        isDark={isDark}
        setIsDark={setIsDark}
        handleToggleDark={handleToggleDark}
        toast={toast}
        showToast={showToast}
        dismissToast={dismissToast}
        handleLogout={handleLogout}
        handleManualLogout={handleManualLogout}
        handleSessionExpired={handleSessionExpired}
        onNavigatePublicPage={handleNavigatePublicPage}
      />
    </Suspense>
  );
}
