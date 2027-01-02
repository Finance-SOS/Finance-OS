import { useCallback, useLayoutEffect, useRef, Suspense, type ReactNode } from 'react';
import { animate } from 'animejs';
import { lazyWithRetry } from './lib/chunkRecovery';
import { prefersReducedMotion } from './lib/animeEffects';
import { isNativePlatform } from './lib/nativeAndroid';
import { useNativeAndroid } from './hooks/useNativeAndroid';
import { usePublicLegalRoute } from './hooks/usePublicLegalRoute';
import { useAppToast } from './hooks/useAppToast';
import { useAppTheme } from './hooks/useAppTheme';
import { useAppAuth } from './hooks/useAppAuth';
import { useMediaQuery } from './hooks/useMediaQuery';
import { CookieConsentBanner } from './components/ui/CookieConsentBanner';
import { AppLoadingFallback } from './components/layout/AppLoadingFallback';

const Auth = lazyWithRetry(() => import('./components/Auth').then((m) => ({ default: m.Auth })));
const PublicHomePage = lazyWithRetry(() =>
  import('./components/public/PublicHomePage').then((m) => ({ default: m.PublicHomePage }))
);
const PublicLegalPage = lazyWithRetry(() =>
  import('./components/PublicLegalPage').then((m) => ({ default: m.PublicLegalPage }))
);
const AuthenticatedShell = lazyWithRetry(() =>
  import('./components/layout/AuthenticatedShell').then((m) => ({ default: m.AuthenticatedShell }))
);

const NOOP = () => {};

function ScreenTransition({
  screenKey,
  children,
}: {
  screenKey: string;
  children: ReactNode;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = wrapperRef.current;
    if (!el || prefersReducedMotion()) return;
    // Evita `transform` no container raiz: qualquer ancestral com `transform` cria
    // um novo containing block e quebra `position: fixed` (ex.: barra inferior mobile).
    el.style.willChange = 'opacity';
    const anim = animate(el, {
      opacity: [0, 1],
      duration: 360,
      ease: 'outQuint',
      onComplete: () => {
        el.style.opacity = '';
        el.style.willChange = '';
      },
    });
    return () => {
      anim.cancel();
      el.style.opacity = '';
      el.style.willChange = '';
    };
  }, [screenKey]);

  return (
    <div ref={wrapperRef} className="min-h-dvh w-full">
      {children}
    </div>
  );
}

export default function App() {
  const { toast, showToast, dismissToast } = useAppToast();
  const { isDark, setIsDark, handleToggleDark } = useAppTheme();
  const isMobileViewport = useMediaQuery('(max-width: 767px)');
  const isStandalonePwa = useMediaQuery('(display-mode: standalone)');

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

  const {
    publicPage,
    guideSlug,
    authRouteMode,
    handleNavigatePublicPage,
    handleOpenAuth,
  } = usePublicLegalRoute({ isAuthenticated: Boolean(token) });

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
        <ScreenTransition key={`public-${publicPage}`} screenKey={`public-${publicPage}`}>
          <Suspense fallback={<AppLoadingFallback variant="fullscreen" />}>
            <PublicLegalPage
              page={publicPage}
              guideSlug={guideSlug}
              onNavigate={handleNavigatePublicPage}
              isDark={isDark}
              onToggleDark={handleToggleDark}
            />
          </Suspense>
        </ScreenTransition>
        <CookieConsentBanner onOpenPublicPage={handleNavigatePublicPage} />
      </>
    );
  }

  if (!token) {
    if (authRouteMode || isNativePlatform() || isStandalonePwa || isMobileViewport) {
      return (
        <>
          <ScreenTransition key="auth" screenKey="auth">
            <Suspense fallback={<AppLoadingFallback variant="fullscreen" />}>
              <Auth
                initialMode={authRouteMode || 'login'}
                onLogin={handleLogin}
                isDark={isDark}
                onToggleDark={handleToggleDark}
                onOpenPublicPage={handleNavigatePublicPage}
              />
            </Suspense>
          </ScreenTransition>
          <CookieConsentBanner onOpenPublicPage={handleNavigatePublicPage} />
        </>
      );
    }

    return (
      <>
        <ScreenTransition key="public-home" screenKey="public-home">
          <Suspense fallback={<AppLoadingFallback variant="fullscreen" />}>
            <PublicHomePage
              onNavigatePublicPage={handleNavigatePublicPage}
              onOpenAuth={handleOpenAuth}
              isDark={isDark}
              onToggleDark={handleToggleDark}
            />
          </Suspense>
        </ScreenTransition>
        <CookieConsentBanner onOpenPublicPage={handleNavigatePublicPage} />
      </>
    );
  }

  const appKey = `app-${user?.id || 'session'}`;
  return (
    <ScreenTransition key={appKey} screenKey={appKey}>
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
    </ScreenTransition>
  );
}
