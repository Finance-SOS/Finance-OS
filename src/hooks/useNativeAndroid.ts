import { useEffect, useRef } from 'react';
import type { AppTab } from '../components/Header';
import type { PublicPageSlug } from '../lib/adsense';
import {
  hideNativeSplashScreen,
  isNativePlatform,
  registerAndroidBackButton,
  registerNativeResumeSync,
  setupNativeKeyboardListeners,
  syncNativeStatusBar,
  triggerNativeHaptic,
} from '../lib/nativeAndroid';

interface UseNativeAndroidOptions {
  isDark: boolean;
  isAuthenticated: boolean;
  publicPage: PublicPageSlug | null;
  onClosePublicPage: () => void;
  currentTab: AppTab;
  onNavigateHome: () => void;
  isCommandPaletteOpen: boolean;
  onCloseCommandPalette: () => void;
  isModalOpen: boolean;
  onCloseModal: () => void;
  isBotOpen: boolean;
  onCloseBot: () => void;
  isCalculatorOpen: boolean;
  onCloseCalculator: () => void;
  isNotesOpen: boolean;
  onCloseNotes: () => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function useNativeAndroid(options: UseNativeAndroidOptions): void {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const lastBackPressRef = useRef(0);

  // Esconde a SplashScreen nativa após o primeiro frame pintado pelo React
  useEffect(() => {
    if (!isNativePlatform()) return;
    document.body.classList.add('native-app');

    const rafId = window.requestAnimationFrame(() => {
      hideNativeSplashScreen();
    });

    const cleanupKeyboard = setupNativeKeyboardListeners();
    const cleanupResume = registerNativeResumeSync();

    return () => {
      window.cancelAnimationFrame(rafId);
      cleanupKeyboard();
      cleanupResume();
      document.body.classList.remove('native-app');
    };
  }, []);

  // Sincroniza cor/estilo da StatusBar (Edge-to-Edge) com o tema e a tela atual
  useEffect(() => {
    // Tanto Dashboard quanto Login usam hero escuro teal no topo; páginas públicas seguem tema claro/escuro
    const hasDarkTopBackdrop = options.publicPage ? options.isDark : true;
    syncNativeStatusBar(hasDarkTopBackdrop);
  }, [options.isDark, options.isAuthenticated, options.publicPage]);

  // Gerencia o botão/gesto Voltar do Android de forma previsível (modais -> abas -> duplo toque para sair)
  useEffect(() => {
    return registerAndroidBackButton(() => {
      const current = optionsRef.current;

      if (current.isCommandPaletteOpen) {
        current.onCloseCommandPalette();
        return true;
      }
      if (current.isModalOpen) {
        current.onCloseModal();
        return true;
      }
      if (current.isBotOpen) {
        current.onCloseBot();
        return true;
      }
      if (current.isCalculatorOpen) {
        current.onCloseCalculator();
        return true;
      }
      if (current.isNotesOpen) {
        current.onCloseNotes();
        return true;
      }

      // Fecha modais/dialogs locais (ex.: confirmação, importação, edição de fatura) via Escape
      const openDialog = document.querySelector('[role="dialog"], [aria-modal="true"]');
      if (openDialog) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return true;
      }

      if (current.publicPage) {
        current.onClosePublicPage();
        return true;
      }

      if (current.isAuthenticated && current.currentTab !== 'overview') {
        triggerNativeHaptic('light');
        current.onNavigateHome();
        return true;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        return false; // Segundo toque dentro de 2s: encerra o app
      }

      lastBackPressRef.current = now;
      triggerNativeHaptic('light');
      current.onShowToast('Pressione voltar novamente para sair', 'info');
      return true;
    });
  }, []);
}
