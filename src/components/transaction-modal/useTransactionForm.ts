import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Transaction, TransactionType } from '../../types';
import { useSettings } from '../../lib/settings';
import { getLocalISODate, getCurrencySymbol } from '../../lib/utils';
import { getStoredFolders, createFolderOnServer } from '../../lib/folders';
import { compressImage } from '../../lib/imageUtils';
import {
  InstallmentAmountMode,
  RecentDescriptionSuggestion,
  RecurrenceFrequency,
  buildTransactionPayload,
  calculateInstallmentBreakdown,
  collectAvailableFolders,
  collectRecentDescriptionSuggestions,
  detectCategoryFromDescription,
  formatInstallmentDateSample,
  parseAmountInput,
  sanitizeAmountInput,
} from './transactionFormHelpers';

interface UseTransactionFormParams {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
  initialType?: TransactionType;
  transactions?: Transaction[];
}

export function useTransactionForm({
  isOpen,
  onClose,
  onSave,
  initialType = 'expense',
  transactions = [],
}: UseTransactionFormParams) {
  const [txType, setTxType] = useState<TransactionType>(initialType);
  const [description, setDescription] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [category, setCategory] = useState<string>('outros');
  const [date, setDate] = useState(getLocalISODate());
  const [isPaid, setIsPaid] = useState(initialType === 'income');
  const [isInstallment, setIsInstallment] = useState(false);
  const [installmentAmountMode, setInstallmentAmountMode] =
    useState<InstallmentAmountMode>('total');
  const [isFixed, setIsFixed] = useState(false);
  const [recurrence, setRecurrence] = useState<RecurrenceFrequency>('mensal');
  const [totalInstallments, setTotalInstallments] = useState('2');
  const [currentInstallment, setCurrentInstallment] = useState('1');
  const [userSelectedCategory, setUserSelectedCategory] = useState(false);
  const [autoDetected, setAutoDetected] = useState(false);
  const [account, setAccount] = useState<string>('');
  const [attachment, setAttachment] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [group, setGroup] = useState('');
  const [isCreatingNewFolder, setIsCreatingNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showFolderPanel, setShowFolderPanel] = useState(false);
  const [showAttachmentPanel, setShowAttachmentPanel] = useState(false);
  const [savedInSession, setSavedInSession] = useState(0);
  const [justSavedNotice, setJustSavedNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);
  const descriptionInputRef = useRef<HTMLInputElement>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const currencySymbol = getCurrencySymbol();

  const { categories: customCats, accounts: customAccs } = useSettings();

  // Pastas persistidas no banco/cache escopado e pastas existentes nas transações
  const [savedCustomFolders, setSavedCustomFolders] = useState<string[]>(() => getStoredFolders());

  useEffect(() => {
    const onFoldersUpdated = () => setSavedCustomFolders(getStoredFolders());
    window.addEventListener('folders-updated', onFoldersUpdated);
    return () => window.removeEventListener('folders-updated', onFoldersUpdated);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const availableFolders = useMemo(
    () => collectAvailableFolders(transactions, savedCustomFolders),
    [transactions, savedCustomFolders],
  );

  const recentSuggestions = useMemo(
    () => collectRecentDescriptionSuggestions(transactions, txType, description, 5),
    [transactions, txType, description],
  );

  useEffect(() => {
    if (isOpen) {
      const nextType = initialType || 'expense';
      setTxType(nextType);
      setIsPaid(nextType === 'expense' ? false : date <= getLocalISODate());
      setFormError(null);
      setSavedInSession(0);
      setJustSavedNotice(null);
      const focusTimer = window.setTimeout(() => {
        amountInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(focusTimer);
    }
  }, [isOpen, initialType]);

  // Keyboard shortcut: ESC to close, Ctrl/Cmd + Enter to submit
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        const submitBtn = document.getElementById('new-fatura-submit-btn');
        submitBtn?.click();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const isIncome = txType === 'income';

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (!file.type.startsWith('image/')) {
      setUploadError('Por favor, envie apenas imagens (PNG, JPG, WEBP).');
      return;
    }

    try {
      setIsUploading(true);
      const base64 = await compressImage(file);
      setAttachment(base64);
      setShowAttachmentPanel(true);
    } catch (err) {
      console.error('Failed to compress image:', err);
      setUploadError('Falha ao processar a imagem. Tente outro arquivo.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAmountChange = (raw: string) => {
    setTotalAmount(sanitizeAmountInput(raw));
    if (formError) setFormError(null);
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDescription(val);
    if (formError) setFormError(null);

    if (!userSelectedCategory) {
      const detected = detectCategoryFromDescription(val, {
        categories: customCats,
        transactions,
        txType,
      });
      if (detected) {
        setCategory(detected);
        setAutoDetected(true);
      } else if (category !== 'outros') {
        setCategory('outros');
        setAutoDetected(false);
      }
    }
  };

  const handleApplySuggestion = (suggestion: RecentDescriptionSuggestion) => {
    setDescription(suggestion.description);
    setFormError(null);

    const catExists = customCats.some((c) => c.id === suggestion.category);
    if (catExists && suggestion.category !== 'outros') {
      setCategory(suggestion.category);
      setAutoDetected(true);
      setUserSelectedCategory(false);
    } else {
      const detected = detectCategoryFromDescription(suggestion.description, {
        categories: customCats,
        transactions,
        txType,
      });
      if (detected) {
        setCategory(detected);
        setAutoDetected(true);
        setUserSelectedCategory(false);
      }
    }

    if (suggestion.account && customAccs.some((a) => a.id === suggestion.account)) {
      setAccount(suggestion.account);
    }
    if (suggestion.group) {
      setGroup(suggestion.group);
    }
    if (!totalAmount.trim() && suggestion.lastAmount > 0) {
      setTotalAmount(suggestion.lastAmount.toFixed(2).replace('.', ','));
    }
  };

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    setUserSelectedCategory(true);
    setAutoDetected(false);
  };

  const handleQuickAdd = (addValue: number) => {
    const current = parseAmountInput(totalAmount);
    const base = Number.isFinite(current) && current > 0 ? current : 0;
    const nextVal = (base + addValue).toFixed(2).replace('.', ',');
    setTotalAmount(nextVal);
    if (formError) setFormError(null);
  };

  const handleDateChange = (newDate: string) => {
    setDate(newDate);
    if (txType === 'income') {
      const today = getLocalISODate();
      setIsPaid(newDate <= today);
    }
  };

  const handleSetQuickDate = (target: 'today' | 'yesterday' | 'tomorrow') => {
    const d = new Date();
    if (target === 'yesterday') {
      d.setDate(d.getDate() - 1);
    } else if (target === 'tomorrow') {
      d.setDate(d.getDate() + 1);
    }
    handleDateChange(getLocalISODate(d));
  };

  const handleTypeSelect = (type: TransactionType) => {
    setTxType(type);
    setFormError(null);
    if (type === 'income') {
      setIsInstallment(false);
      setInstallmentAmountMode('total');
      setIsPaid(date <= getLocalISODate());
    } else {
      setIsPaid(false);
    }

    if (!userSelectedCategory && description.trim()) {
      const detected = detectCategoryFromDescription(description, {
        categories: customCats,
        transactions,
        txType: type,
      });
      if (detected) {
        setCategory(detected);
        setAutoDetected(true);
      } else if (category !== 'outros') {
        setCategory('outros');
        setAutoDetected(false);
      }
    }
  };

  const resetForm = (preserveType?: TransactionType) => {
    const targetType = preserveType ?? initialType;
    setDescription('');
    setTotalAmount('');
    setIsPaid(targetType === 'income' ? date <= getLocalISODate() : false);
    setIsInstallment(false);
    setInstallmentAmountMode('total');
    setIsFixed(false);
    setRecurrence('mensal');
    setTotalInstallments('2');
    setCurrentInstallment('1');
    setCategory('outros');
    setUserSelectedCategory(false);
    setAutoDetected(false);
    setAccount('');
    setAttachment('');
    setUploadError(null);
    setFormError(null);
    setGroup('');
    setIsCreatingNewFolder(false);
    setNewFolderName('');
    setShowFolderPanel(false);
    setShowAttachmentPanel(false);
  };

  const submitTransaction = (keepOpen: boolean) => {
    const parsedAmount = parseAmountInput(totalAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Informe um valor válido maior que zero.');
      amountInputRef.current?.focus();
      return;
    }

    if (!description.trim()) {
      setFormError(
        isIncome
          ? 'Informe uma descrição para a receita.'
          : 'Informe uma descrição para a fatura.',
      );
      descriptionInputRef.current?.focus();
      return;
    }

    const result = buildTransactionPayload({
      description,
      totalAmount,
      txType,
      category,
      date,
      isPaid,
      isInstallment,
      installmentAmountMode,
      isFixed,
      recurrence,
      totalInstallments,
      currentInstallment,
      account,
      attachment,
      group,
      isCreatingNewFolder,
      newFolderName,
    });

    if (!result) {
      setFormError('Não foi possível validar os dados do lançamento.');
      return;
    }

    const { tx, trimmedGroup } = result;

    if (trimmedGroup && !savedCustomFolders.includes(trimmedGroup)) {
      const updated = [...savedCustomFolders, trimmedGroup].sort((a, b) => a.localeCompare(b));
      setSavedCustomFolders(updated);
      createFolderOnServer(trimmedGroup).catch(() => {});
    }

    onSave(tx);

    if (keepOpen) {
      setSavedInSession((prev) => prev + 1);
      setJustSavedNotice(
        isIncome ? 'Receita salva! Cadastre a próxima.' : 'Fatura salva! Cadastre a próxima.',
      );
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = window.setTimeout(() => setJustSavedNotice(null), 2800);
      resetForm(txType);
      window.setTimeout(() => amountInputRef.current?.focus(), 40);
    } else {
      onClose();
      resetForm();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitTransaction(false);
  };

  const handleSaveAndAddAnother = () => {
    submitTransaction(true);
  };

  const parsedAmount = parseAmountInput(totalAmount);
  const amountNum = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0;
  const instCountNum = parseInt(totalInstallments, 10) || 1;
  const currentInstNum = parseInt(currentInstallment, 10) || 1;
  const { installmentValue, totalPurchaseValue } = calculateInstallmentBreakdown(
    amountNum,
    isInstallment,
    isIncome,
    instCountNum,
    installmentAmountMode,
  );
  const installmentDateSample = formatInstallmentDateSample(date, instCountNum, currentInstNum);

  const selectedCatObj = customCats.find((c) => c.id === category) || {
    label: category,
    color: '#6b7280',
  };
  const selectedAccObj = customAccs.find((a) => a.id === account);
  const effectiveGroup = (
    isCreatingNewFolder && newFolderName.trim() ? newFolderName : group
  ).trim();

  return {
    // State
    isIncome,
    description,
    totalAmount,
    setTotalAmount: handleAmountChange,
    category,
    date,
    isPaid,
    setIsPaid,
    isInstallment,
    setIsInstallment,
    installmentAmountMode,
    setInstallmentAmountMode,
    isFixed,
    setIsFixed,
    recurrence,
    setRecurrence,
    totalInstallments,
    setTotalInstallments,
    currentInstallment,
    setCurrentInstallment,
    userSelectedCategory,
    autoDetected,
    account,
    setAccount,
    attachment,
    setAttachment,
    uploadError,
    formError,
    group,
    setGroup,
    effectiveGroup,
    isCreatingNewFolder,
    setIsCreatingNewFolder,
    newFolderName,
    setNewFolderName,
    isUploading,
    showFolderPanel,
    setShowFolderPanel,
    showAttachmentPanel,
    setShowAttachmentPanel,
    savedInSession,
    justSavedNotice,
    fileInputRef,
    amountInputRef,
    descriptionInputRef,
    currencySymbol,
    // Collections & derived values
    customCats,
    customAccs,
    availableFolders,
    recentSuggestions,
    amountNum,
    totalPurchaseValue,
    instCountNum,
    currentInstNum,
    installmentValue,
    installmentDateSample,
    selectedCatObj,
    selectedAccObj,
    // Handlers
    handleFileUpload,
    handleDescriptionChange,
    handleApplySuggestion,
    handleCategoryChange,
    handleQuickAdd,
    handleSetQuickDate,
    handleDateChange,
    handleTypeSelect,
    handleSubmit,
    handleSaveAndAddAnother,
  };
}
