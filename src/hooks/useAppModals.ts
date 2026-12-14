import { useState, useEffect, useCallback } from 'react';
import { getStoredNotes } from '../lib/notes';

export function useAppModals() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<'expense' | 'income'>('expense');
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isBotOpen, setIsBotOpen] = useState(false);
  const [isBalanceModalOpen, setIsBalanceModalOpen] = useState(false);
  const [notesCount, setNotesCount] = useState<number>(() => getStoredNotes().length);

  const handleOpenNewTransaction = useCallback((type: 'expense' | 'income' = 'expense') => {
    setModalInitialType(type);
    setIsModalOpen(true);
  }, []);

  const handleOpenNewIncome = useCallback(() => {
    setModalInitialType('income');
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleToggleNotes = useCallback(() => {
    setIsNotesOpen((prev) => !prev);
  }, []);

  const handleCloseNotes = useCallback(() => {
    setIsNotesOpen(false);
  }, []);

  const handleToggleCalculator = useCallback(() => {
    setIsCalculatorOpen((prev) => !prev);
  }, []);

  const handleCloseCalculator = useCallback(() => {
    setIsCalculatorOpen(false);
  }, []);

  const handleToggleBot = useCallback(() => {
    setIsBotOpen((prev) => !prev);
  }, []);

  const handleCloseBot = useCallback(() => {
    setIsBotOpen(false);
  }, []);

  const handleOpenBalanceModal = useCallback(() => {
    setIsBalanceModalOpen(true);
  }, []);

  const handleCloseBalanceModal = useCallback(() => {
    setIsBalanceModalOpen(false);
  }, []);

  const resetModals = useCallback((options?: { includeWidgets?: boolean }) => {
    setIsModalOpen(false);
    setIsBalanceModalOpen(false);
    if (options?.includeWidgets) {
      setIsNotesOpen(false);
      setIsCalculatorOpen(false);
      setIsBotOpen(false);
    }
  }, []);

  // Mantém a contagem de notas sincronizada sem precisar montar NotesWidget antecipadamente
  useEffect(() => {
    const refreshNotesCount = (e?: Event) => {
      const custom = e as CustomEvent<unknown[]>;
      if (custom?.detail && Array.isArray(custom.detail)) {
        setNotesCount(custom.detail.length);
      } else {
        setNotesCount(getStoredNotes().length);
      }
    };
    window.addEventListener('financial-notes-updated', refreshNotesCount);
    window.addEventListener('session-updated', refreshNotesCount);
    return () => {
      window.removeEventListener('financial-notes-updated', refreshNotesCount);
      window.removeEventListener('session-updated', refreshNotesCount);
    };
  }, []);

  return {
    isModalOpen,
    modalInitialType,
    isNotesOpen,
    isCalculatorOpen,
    isBotOpen,
    isBalanceModalOpen,
    notesCount,
    handleOpenNewTransaction,
    handleOpenNewIncome,
    handleCloseModal,
    handleToggleNotes,
    handleCloseNotes,
    handleToggleCalculator,
    handleCloseCalculator,
    handleToggleBot,
    handleCloseBot,
    handleOpenBalanceModal,
    handleCloseBalanceModal,
    resetModals,
  };
}
