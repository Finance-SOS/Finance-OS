import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Transaction, TransactionType } from '../../types';
import { useSettings } from '../../lib/settings';
import { getLocalISODate, getCurrencySymbol } from '../../lib/utils';
import { getStoredFolders, createFolderOnServer } from '../../lib/folders';
import { compressImage } from '../../lib/imageUtils';
import {
  RecurrenceFrequency,
  buildTransactionPayload,
  calculateInstallmentValue,
  collectAvailableFolders,
  detectCategoryFromDescription,
  formatInstallmentDateSample,
  parseAmountInput,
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
  const [isFixed, setIsFixed] = useState(false);
  const [recurrence, setRecurrence] = useState<RecurrenceFrequency>('mensal');
  const [totalInstallments, setTotalInstallments] = useState('2');
  const [currentInstallment, setCurrentInstallment] = useState('1');
  const [userSelectedCategory, setUserSelectedCategory] = useState(false);
  const [autoDetected, setAutoDetected] = useState(false);
  const [account, setAccount] = useState<string>('');
  const [attachment, setAttachment] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [group, setGroup] = useState('');
  const [isCreatingNewFolder, setIsCreatingNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const currencySymbol = getCurrencySymbol();

  const { categories: customCats, accounts: customAccs } = useSettings();

  // Pastas persistidas no banco/cache escopado e pastas existentes nas transações
  const [savedCustomFolders, setSavedCustomFolders] = useState<string[]>(() => getStoredFolders());

  useEffect(() => {
    const onFoldersUpdated = () => setSavedCustomFolders(getStoredFolders());
    window.addEventListener('folders-updated', onFoldersUpdated);
    return () => window.removeEventListener('folders-updated', onFoldersUpdated);
  }, []);

  const availableFolders = useMemo(
    () => collectAvailableFolders(transactions, savedCustomFolders),
    [transactions, savedCustomFolders],
  );

  useEffect(() => {
    if (isOpen) {
      const nextType = initialType || 'expense';
      setTxType(nextType);
      if (nextType === 'expense') {
        setIsPaid(false);
      } else {
        setIsPaid(date <= getLocalISODate());
      }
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
    } catch (err) {
      console.error('Failed to compress image:', err);
      setUploadError('Falha ao processar a imagem. Tente outro arquivo.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDescription(val);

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

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    setUserSelectedCategory(true);
    setAutoDetected(false);
  };

  const handleQuickAdd = (addValue: number) => {
    const current = parseAmountInput(totalAmount) || 0;
    const nextVal = (current + addValue).toFixed(2);
    setTotalAmount(nextVal);
  };

  const handleDateChange = (newDate: string) => {
    setDate(newDate);
    // Se for receita e a data for futura, sugerir status inicial "A Receber"
    if (txType === 'income') {
      const today = getLocalISODate();
      if (newDate > today) {
        setIsPaid(false);
      } else {
        setIsPaid(true);
      }
    }
  };

  const handleSetQuickDate = (target: 'today' | 'yesterday') => {
    const d = new Date();
    if (target === 'yesterday') {
      d.setDate(d.getDate() - 1);
    }
    const newDateStr = getLocalISODate(d);
    handleDateChange(newDateStr);
  };

  const handleTypeSelect = (type: TransactionType) => {
    setTxType(type);
    if (type === 'income') {
      setIsInstallment(false);
      const today = getLocalISODate();
      setIsPaid(date <= today);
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

  const resetForm = () => {
    setDescription('');
    setTotalAmount('');
    setIsPaid(initialType === 'income');
    setIsInstallment(false);
    setIsFixed(false);
    setRecurrence('mensal');
    setTotalInstallments('2');
    setCurrentInstallment('1');
    setCategory('outros');
    setUserSelectedCategory(false);
    setAutoDetected(false);
    setAccount('');
    setAttachment('');
    setGroup('');
    setIsCreatingNewFolder(false);
    setNewFolderName('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const result = buildTransactionPayload({
      description,
      totalAmount,
      txType,
      category,
      date,
      isPaid,
      isInstallment,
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

    if (!result) return;

    const { tx, trimmedGroup } = result;

    if (trimmedGroup && !savedCustomFolders.includes(trimmedGroup)) {
      const updated = [...savedCustomFolders, trimmedGroup].sort((a, b) => a.localeCompare(b));
      setSavedCustomFolders(updated);
      createFolderOnServer(trimmedGroup).catch(() => {});
    }

    onSave(tx);
    onClose();
    resetForm();
  };

  const amountNum = parseAmountInput(totalAmount) || 0;
  const instCountNum = parseInt(totalInstallments, 10) || 1;
  const currentInstNum = parseInt(currentInstallment, 10) || 1;
  const installmentValue = calculateInstallmentValue(amountNum, isInstallment, isIncome, instCountNum);
  const installmentDateSample = formatInstallmentDateSample(date, instCountNum, currentInstNum);

  const selectedCatObj = customCats.find((c) => c.id === category) || { label: category, color: '#6b7280' };
  const selectedAccObj = customAccs.find((a) => a.id === account);

  return {
    // State
    isIncome,
    description,
    totalAmount,
    setTotalAmount,
    category,
    date,
    isPaid,
    setIsPaid,
    isInstallment,
    setIsInstallment,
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
    group,
    setGroup,
    isCreatingNewFolder,
    setIsCreatingNewFolder,
    newFolderName,
    setNewFolderName,
    isUploading,
    fileInputRef,
    currencySymbol,
    // Collections & derived values
    customCats,
    customAccs,
    availableFolders,
    amountNum,
    instCountNum,
    currentInstNum,
    installmentValue,
    installmentDateSample,
    selectedCatObj,
    selectedAccObj,
    // Handlers
    handleFileUpload,
    handleDescriptionChange,
    handleCategoryChange,
    handleQuickAdd,
    handleSetQuickDate,
    handleDateChange,
    handleTypeSelect,
    handleSubmit,
  };
}
