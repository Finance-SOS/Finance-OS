import { useEffect } from 'react';

interface KeyboardShortcutsOptions {
  onNewTransaction?: () => void;
  onToggleDarkMode?: () => void;
  onTogglePrivacy?: () => void;
  onSelectTab?: (tab: 'overview' | 'transactions' | 'planning' | 'savings' | 'settings') => void;
  onToggleNotes?: () => void;
}

export function useKeyboardShortcuts({
  onNewTransaction,
  onToggleDarkMode,
  onTogglePrivacy,
  onSelectTab,
  onToggleNotes,
}: KeyboardShortcutsOptions) {
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isTyping = activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' || 
        activeEl.tagName === 'SELECT' || 
        (activeEl as HTMLElement).isContentEditable
      );

      if (isTyping) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!e.key) return;
      const key = e.key.toLowerCase();

      if (key === 'n' && onNewTransaction) {
        e.preventDefault();
        onNewTransaction();
      } else if (key === 'o' && onToggleNotes) {
        e.preventDefault();
        onToggleNotes();
      } else if (key === 'd' && onToggleDarkMode) {
        e.preventDefault();
        onToggleDarkMode();
      } else if (key === 'p' && onTogglePrivacy) {
        e.preventDefault();
        onTogglePrivacy();
      } else if (key === '1' && onSelectTab) {
        e.preventDefault();
        onSelectTab('overview');
      } else if (key === '2' && onSelectTab) {
        e.preventDefault();
        onSelectTab('transactions');
      } else if (key === '3' && onSelectTab) {
        e.preventDefault();
        onSelectTab('planning');
      } else if (key === '4' && onSelectTab) {
        e.preventDefault();
        onSelectTab('savings');
      } else if (key === '5' && onSelectTab) {
        e.preventDefault();
        onSelectTab('settings');
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [onNewTransaction, onToggleDarkMode, onTogglePrivacy, onSelectTab, onToggleNotes]);
}
