import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'motion/react';
import { Transaction, TransactionType } from '../types';
import { categoryKeywords } from '../lib/constants';
import { useSettings } from '../lib/settings';
import { getLocalISODate, formatCurrency, getCurrencySymbol } from '../lib/utils';
import { setDayInDateString, getDayFromDateString, addMonthsToDateString } from '../lib/dateUtils';
import { getStoredFolders, createFolderOnServer } from '../lib/folders';
import { compressImage } from '../lib/imageUtils';
import { isSafeRasterDataImage } from '../lib/safeLinks';
import { generateClientId } from '../lib/session';
import { CustomSelect } from './ui/CustomSelect';

const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({
  value: i + 1,
  label: `Dia ${String(i + 1).padStart(2, '0')}`,
}));
import { 
  Camera, 
  X, 
  Minus, 
  Plus, 
  TrendingDown, 
  TrendingUp,
  Calendar, 
  CreditCard, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Receipt, 
  Repeat, 
  Layers, 
  Paperclip,
  Check,
  Folder,
  FolderPlus,
  Info
} from 'lucide-react';

interface NewTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
  initialType?: TransactionType;
  transactions?: Transaction[];
}

export function NewTransactionModal({ isOpen, onClose, onSave, initialType = 'expense', transactions = [] }: NewTransactionModalProps) {
  const [txType, setTxType] = useState<TransactionType>(initialType);
  const [description, setDescription] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [category, setCategory] = useState<string>('outros');
  const [date, setDate] = useState(getLocalISODate());
  const [isPaid, setIsPaid] = useState(true);
  const [isInstallment, setIsInstallment] = useState(false);
  const [isFixed, setIsFixed] = useState(false);
  const [recurrence, setRecurrence] = useState<'mensal' | 'semanal' | 'anual'>('mensal');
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

  const availableFolders = useMemo(() => {
    const set = new Set<string>();
    if (transactions && transactions.length > 0) {
      transactions.forEach(t => {
        if (t.group && t.group.trim()) set.add(t.group.trim());
      });
    }
    savedCustomFolders.forEach(f => {
      if (f && f.trim()) set.add(f.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [transactions, savedCustomFolders]);

  useEffect(() => {
    if (isOpen) {
      setTxType(initialType || 'expense');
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

  if (!isOpen) return null;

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
      const lowerVal = (val || '').toLowerCase();
      let foundCategory = false;
      for (const [cat, keywords] of Object.entries(categoryKeywords)) {
        if (keywords.some(kw => lowerVal.includes(kw))) {
          setCategory(cat);
          foundCategory = true;
          setAutoDetected(true);
          break;
        }
      }
      if (!foundCategory && category !== 'outros') {
        setCategory('outros');
        setAutoDetected(false);
      }
    }
  };

  const handleQuickAdd = (addValue: number) => {
    const current = parseFloat(totalAmount.replace(',', '.')) || 0;
    const nextVal = (current + addValue).toFixed(2);
    setTotalAmount(nextVal);
  };

  const handleSetQuickDate = (target: 'today' | 'yesterday') => {
    const d = new Date();
    if (target === 'yesterday') {
      d.setDate(d.getDate() - 1);
    }
    const newDateStr = getLocalISODate(d);
    handleDateChange(newDateStr);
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

  const handleTypeSelect = (type: TransactionType) => {
    setTxType(type);
    if (type === 'income') {
      setIsInstallment(false);
      const today = getLocalISODate();
      if (date > today) {
        setIsPaid(false);
      } else {
        setIsPaid(true);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = parseFloat(totalAmount.replace(',', '.'));
    if (isNaN(amountNum) || amountNum <= 0) return;

    let finalAmount = Number(amountNum.toFixed(2));
    const finalTotalAmount = Number(amountNum.toFixed(2));
    let finalCurrent = 1;
    let finalTotalInst = 1;

    if (isInstallment && !isIncome) {
      const instCount = Math.max(1, parseInt(totalInstallments, 10) || 1);
      const currInst = Math.min(instCount, Math.max(1, parseInt(currentInstallment, 10) || 1));
      finalAmount = Number((amountNum / instCount).toFixed(2));
      finalCurrent = currInst;
      finalTotalInst = instCount;
    }

    // Se o usuário digitou um nome de nova pasta sem clicar em "Usar", aplica automaticamente no submit
    const trimmedGroup = (isCreatingNewFolder && newFolderName.trim() ? newFolderName : group).trim();

    if (trimmedGroup && !savedCustomFolders.includes(trimmedGroup)) {
      const updated = [...savedCustomFolders, trimmedGroup].sort((a, b) => a.localeCompare(b));
      setSavedCustomFolders(updated);
      createFolderOnServer(trimmedGroup).catch(() => {});
    }

    const tx: Transaction = {
      id: generateClientId('tx'),
      description: description.trim() || (isIncome ? 'Receita sem título' : 'Fatura sem título'),
      amount: finalAmount,
      totalAmount: finalTotalAmount,
      currentInstallment: finalCurrent,
      totalInstallments: finalTotalInst,
      type: txType,
      category,
      date,
      isFixed,
      isPaid,
      recurrence: isFixed ? recurrence : undefined,
      account: account || undefined,
      attachment: attachment.trim() || undefined,
      group: trimmedGroup || undefined,
    };

    onSave(tx);
    onClose();
    
    resetForm();
  };

  const resetForm = () => {
    setDescription('');
    setTotalAmount('');
    setIsPaid(true);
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

  const amountNum = parseFloat(totalAmount.replace(',', '.')) || 0;
  const instCountNum = parseInt(totalInstallments, 10) || 1;
  const currentInstNum = parseInt(currentInstallment, 10) || 1;
  const installmentValue =
    isInstallment && !isIncome && instCountNum > 0
      ? Number((amountNum / instCountNum).toFixed(2))
      : Number(amountNum.toFixed(2));
  
  const selectedCatObj = customCats.find(c => c.id === category) || { label: category, color: '#6b7280' };
  const selectedAccObj = customAccs.find(a => a.id === account);

  const getInstallmentDateSample = () => {
    if (!date) return '';
    const endDateIso = addMonthsToDateString(date, Math.max(0, instCountNum - currentInstNum));
    const [sy, sm, sd] = date.split('-').map(Number);
    const [ey, em, ed] = endDateIso.split('-').map(Number);
    const startDate = new Date(sy, sm - 1, sd);
    const endDate = new Date(ey, em - 1, ed);
    const format = (dt: Date) => dt.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
    return `Início: ${format(startDate)} • Término: ${format(endDate)}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-transaction-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs transition-all overflow-y-auto"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.98, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 24 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        className="relative modal-content bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden sm:my-auto flex flex-col max-h-[92dvh] sm:max-h-[90vh]"
      >
        
        {/* Dynamic Header */}
        <div className="relative px-4 py-4 sm:px-6 sm:py-5 border-b border-zinc-200 dark:border-[#242730] bg-zinc-50/70 dark:bg-[#181b21] transition-colors shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                isIncome 
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25' 
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
              }`}>
                {isIncome ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
              </div>
              <div>
                <h2 id="new-transaction-modal-title" className="text-base sm:text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  {isIncome ? 'Nova receita' : 'Nova fatura'}
                </h2>
                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                  {isIncome ? 'Registre salários, rendimentos ou entradas no caixa' : 'Cadastre os detalhes da sua fatura ou despesa'}
                </p>
              </div>
            </div>
            
            <button 
              onClick={onClose} 
              type="button"
              className="w-9 h-9 rounded-xl bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xs"
              title="Fechar (ESC)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Type Switcher (Despesa vs Receita) */}
          <div className="mt-4 grid grid-cols-2 gap-1.5 bg-white/80 dark:bg-[#13151a]/80 p-1 rounded-2xl border border-zinc-200/80 dark:border-[#242730]">
            <button
              type="button"
              onClick={() => handleTypeSelect('expense')}
              className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                !isIncome
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Despesa / Fatura</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeSelect('income')}
              className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isIncome
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Receita / Entrada</span>
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form id="new-fatura-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5">
          
          {/* Amount Section */}
          <div className="bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-3.5 sm:p-4 rounded-2xl space-y-2.5 sm:space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                {isIncome ? 'Valor da Entrada' : `Valor Total ${isInstallment ? '(Compra Completa)' : ''}`}
              </label>
              
              {/* Quick Add Presets */}
              <div className="flex items-center gap-1 flex-wrap">
                {(isIncome ? [100, 500, 1000, 2500] : [10, 50, 100, 500]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleQuickAdd(preset)}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#262a35] transition-all cursor-pointer shadow-xs"
                    title={`Adicionar +${currencySymbol} ${preset}`}
                  >
                    +{preset}
                  </button>
                ))}
                {totalAmount && (
                  <button
                    type="button"
                    onClick={() => setTotalAmount('')}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 transition-colors cursor-pointer"
                  >
                    Limpar
                  </button>
                )}
              </div>
            </div>

            <div className="relative flex items-center">
              <span className={`absolute left-4 font-semibold text-xl sm:text-2xl pointer-events-none ${
                isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}>
                {currencySymbol}
              </span>
              <input 
                required
                type="number"
                step="0.01"
                min="0.01"
                value={totalAmount}
                onChange={e => setTotalAmount(e.target.value)}
                className={`w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-2xl pl-12 pr-4 py-3.5 text-2xl sm:text-3xl font-semibold font-mono-numbers transition-all outline-none shadow-xs ${
                  isIncome
                    ? 'text-emerald-600 dark:text-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                    : 'text-rose-600 dark:text-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                }`} 
                placeholder="0,00" 
              />
            </div>
          </div>

          {/* Description & Category */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">
                  {isIncome ? 'Descrição da Receita' : 'Descrição da Fatura'}
                </label>
                {autoDetected && !userSelectedCategory && (
                  <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-300 bg-indigo-500/20 border border-indigo-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse backdrop-blur-md">
                    <Sparkles className="w-3 h-3" /> Categoria Sugerida
                  </span>
                )}
              </div>
              <input 
                required
                value={description}
                onChange={handleDescriptionChange}
                className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold text-zinc-900 dark:text-white transition-all outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs" 
                placeholder={isIncome ? 'Ex: Salário Mensal, Freelance, Dividendos...' : 'Ex: Supermercado, Aluguel, Uber...'} 
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Category Dropdown with Color Pill */}
              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
                  Categoria
                </label>
                <CustomSelect
                  value={category}
                  onChange={val => {
                    setCategory(val);
                    setUserSelectedCategory(true);
                    setAutoDetected(false);
                  }}
                  dotColor={selectedCatObj.color}
                  size="lg"
                  className="w-full"
                  options={customCats.map(cat => ({
                    value: cat.id,
                    label: cat.label,
                    dotColor: cat.color,
                  }))}
                />
              </div>

              {/* Payment Account/Method */}
              <div>
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
                  Método / Conta
                </label>
                <CustomSelect
                  value={account}
                  onChange={val => setAccount(val)}
                  icon={<CreditCard className="w-4 h-4 text-indigo-500" />}
                  size="lg"
                  className="w-full"
                  options={[
                    { value: '', label: 'Não informado', dotColor: '#94a3b8' },
                    ...customAccs.map(acc => ({
                      value: acc.id,
                      label: acc.label,
                      dotColor: acc.color,
                    })),
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Date & Payment Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest flex items-center gap-1.5 mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>{isIncome ? 'Data do Recebimento' : 'Vencimento da Fatura'}</span>
              </label>
              <div className="flex items-center gap-2">
                <CustomSelect
                  value={getDayFromDateString(date)}
                  onChange={val => {
                    const newDate = setDayInDateString(date || getLocalISODate(), Number(val));
                    handleDateChange(newDate);
                  }}
                  variant="indigo"
                  size="lg"
                  className="shrink-0 w-25"
                  menuMinWidth={140}
                  title="Escolher o dia de vencimento (1 a 31)"
                  options={DAY_OPTIONS}
                />
                <input 
                  required
                  type="date"
                  value={date}
                  onChange={e => handleDateChange(e.target.value)}
                  className="flex-1 min-w-0 h-10.5 bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-2xl px-3 py-2 text-xs font-bold text-zinc-800 dark:text-zinc-100 transition-all outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 cursor-pointer shadow-xs" 
                />
              </div>
            </div>

            {/* Status Toggle (Pago vs Pendente / Recebido vs A Receber) */}
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
                {isIncome ? 'Status da Entrada' : 'Status de Pagamento'}
              </label>
              <div className="flex bg-zinc-100 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-1 rounded-2xl shadow-xs h-10.5">
                <button
                  type="button"
                  onClick={() => setIsPaid(true)}
                  className={`flex-1 h-full px-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isPaid 
                      ? 'bg-emerald-500 text-white shadow-md' 
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                  title={isIncome ? "Entrada já creditada e somada no balanço" : "Fatura paga"}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isIncome ? 'Recebido' : 'Pago'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaid(false)}
                  className={`flex-1 h-full px-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    !isPaid 
                      ? 'bg-amber-500 text-white shadow-md' 
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                  title={isIncome ? "Entrada prevista, só somará no vencimento" : "Fatura pendente"}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{isIncome ? 'A Receber' : 'Pendente'}</span>
                </button>
              </div>
            </div>

            {/* Quick Due Date Buttons Bar */}
            <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-zinc-50/90 dark:bg-[#181b21]/90 border border-zinc-200/80 dark:border-[#242730] rounded-2xl px-3.5 py-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5 shrink-0">
                <Calendar className="w-3 h-3 text-indigo-500 shrink-0" />
                <span>{isIncome ? 'Dia Rápido:' : 'Dia de Vencimento:'}</span>
              </span>
              <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5 w-full sm:w-auto">
                {[5, 10, 15, 20, 25].map(d => {
                  const isSelectedDay = getDayFromDateString(date) === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleDateChange(setDayInDateString(date || getLocalISODate(), d))}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-xl border transition-all cursor-pointer whitespace-nowrap text-center ${
                        isSelectedDay
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                          : 'bg-white dark:bg-zinc-800/90 border-zinc-200/90 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 dark:hover:border-indigo-500/50 hover:text-indigo-600 dark:hover:text-indigo-400'
                      }`}
                      title={`Definir vencimento para o dia ${d}`}
                    >
                      Dia {String(d).padStart(2, '0')}
                    </button>
                  );
                })}
                <button 
                  type="button" 
                  onClick={() => handleSetQuickDate('today')}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-xl border transition-all cursor-pointer whitespace-nowrap text-center ${
                    date === getLocalISODate()
                      ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/40'
                      : 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200/80 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100/80 dark:hover:bg-indigo-900/40'
                  }`}
                  title="Definir para a data de hoje"
                >
                  Hoje
                </button>
              </div>
            </div>

            {/* Aviso Informativo para Receitas Futuras */}
            {isIncome && date > getLocalISODate() && !isPaid && (
              <div className="sm:col-span-2 p-3 rounded-2xl bg-teal-500/10 border border-teal-500/25 flex items-start gap-2.5 text-teal-800 dark:text-teal-300 animate-in fade-in duration-200">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-teal-600 dark:text-teal-400" />
                <p className="text-xs font-bold leading-relaxed">
                  Esta receita está agendada para <strong>{date.split('-').reverse().join('/')}</strong>. Como o status é <em>"A Receber"</em>, ela <strong>só será somada ao total de receitas quando vencer nessa data</strong> (ou quando você marcá-la como <em>"Recebido"</em>).
                </p>
              </div>
            )}
          </div>

          {/* Pasta / Agrupamento (Fatura ou Receita) */}
          <div className="bg-zinc-50/80 dark:bg-[#181b21]/80 border border-zinc-200/80 dark:border-[#242730] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-widest flex items-center gap-1.5">
                <Folder className="w-3.5 h-3.5 text-indigo-500" />
                <span>Colocar em uma Pasta (Opcional)</span>
              </label>
              {group && (
                <button
                  type="button"
                  onClick={() => setGroup('')}
                  className="text-[11px] font-bold text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                >
                  Remover da pasta
                </button>
              )}
            </div>

            {!isCreatingNewFolder ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1">
                  <CustomSelect
                    value={group}
                    onChange={(val) => {
                      if (val === '__create_new__') {
                        setIsCreatingNewFolder(true);
                        setNewFolderName('');
                      } else {
                        setGroup(val);
                      }
                    }}
                    icon={<Folder className="w-4 h-4 text-indigo-500" />}
                    placeholder="Selecione uma pasta existente..."
                    className="w-full"
                    options={[
                      { value: '', label: 'Sem pasta (Nenhum grupo)', dotColor: '#94a3b8' },
                      ...availableFolders.map(f => ({
                        value: f,
                        label: f,
                        dotColor: '#6366f1',
                      })),
                      { value: '__create_new__', label: '+ Criar nova pasta...', dotColor: '#10b981' }
                    ]}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingNewFolder(true);
                    setNewFolderName('');
                  }}
                  className="px-3.5 py-2.5 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Nova Pasta</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Folder className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-500 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Nome da pasta (ex: Viagem Salvador, Reforma, IPVA...)"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newFolderName.trim()) {
                          setGroup(newFolderName.trim());
                          setIsCreatingNewFolder(false);
                        }
                      } else if (e.key === 'Escape') {
                        e.stopPropagation();
                        setIsCreatingNewFolder(false);
                      }
                    }}
                    className="w-full bg-white dark:bg-[#181b21] border border-indigo-500/50 rounded-2xl pl-10 pr-3 py-2 text-xs font-bold text-zinc-800 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/25 shadow-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (newFolderName.trim()) {
                      setGroup(newFolderName.trim());
                      setIsCreatingNewFolder(false);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Usar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingNewFolder(false)}
                  className="px-3 py-2 rounded-xl bg-zinc-200 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300 text-xs font-bold cursor-pointer hover:bg-zinc-300 dark:hover:bg-[#262a35]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Quick chips of available folders */}
            {availableFolders.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mr-1">
                  Pastas:
                </span>
                {availableFolders.map((f) => {
                  const isSelected = group === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setGroup(isSelected ? '' : f)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                          : 'bg-white dark:bg-zinc-800/80 border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 dark:hover:border-indigo-500/60'
                      }`}
                    >
                      <Folder className={`w-3 h-3 ${isSelected ? 'text-white' : 'text-indigo-500'}`} />
                      <span>{f}</span>
                      {isSelected && <Check className="w-3 h-3 ml-0.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Advanced Switches: Installments & Recurring */}
          <div className="bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-4 rounded-2xl space-y-4 transition-all">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Installment Checkbox (Only for expenses) */}
              {!isIncome && (
                <label className="flex items-center gap-2.5 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={isInstallment}
                    onChange={e => { 
                      setIsInstallment(e.target.checked); 
                      if (e.target.checked) setIsFixed(false); 
                    }}
                    className="w-4 h-4 text-indigo-600 rounded border-zinc-300 focus:ring-indigo-500" 
                  />
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      Compra Parcelada
                    </span>
                  </div>
                </label>
              )}

              {/* Recurring Checkbox */}
              <label className="flex items-center gap-2.5 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={isFixed}
                  onChange={e => { 
                    setIsFixed(e.target.checked); 
                    if (e.target.checked) setIsInstallment(false); 
                  }}
                  className="w-4 h-4 text-purple-600 rounded border-zinc-300 focus:ring-purple-500" 
                />
                <div className="flex items-center gap-1.5">
                  <Repeat className="w-4 h-4 text-purple-500" />
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    {isIncome ? 'Receita Recorrente / Salário Fixo' : 'Fatura Recorrente / Fixa'}
                  </span>
                </div>
              </label>
            </div>

            {/* Installment Detailed Controls */}
            {isInstallment && !isIncome && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="pt-3 border-t border-zinc-200/60 dark:border-white/10 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  
                  {/* Presets */}
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 mr-1">Rápido:</span>
                    {[2, 3, 6, 10, 12, 24].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          setTotalInstallments(num.toString());
                          if (parseInt(currentInstallment) > num) setCurrentInstallment(num.toString());
                        }}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
                          instCountNum === num
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#262a35]'
                        }`}
                      >
                        {num}x
                      </button>
                    ))}
                  </div>

                  {/* Steppers */}
                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-xl p-1 shadow-xs">
                      <span className="text-[10px] font-semibold uppercase px-2 text-zinc-400">Parcela:</span>
                      <button 
                        type="button" 
                        onClick={() => setCurrentInstallment(Math.max(1, currentInstNum - 1).toString())}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold text-zinc-800 dark:text-white">
                        {currentInstNum}
                      </span>
                      <button 
                        type="button" 
                        onClick={() => setCurrentInstallment(Math.min(instCountNum, currentInstNum + 1).toString())}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-xl p-1 shadow-xs">
                      <span className="text-[10px] font-semibold uppercase px-2 text-zinc-400">Total:</span>
                      <button 
                        type="button" 
                        onClick={() => {
                          const newVal = Math.max(2, instCountNum - 1).toString();
                          setTotalInstallments(newVal);
                          if (currentInstNum > parseInt(newVal)) setCurrentInstallment(newVal);
                        }}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold text-zinc-800 dark:text-white">
                        {instCountNum}x
                      </span>
                      <button 
                        type="button" 
                        onClick={() => setTotalInstallments((instCountNum + 1).toString())}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-300 hover:text-indigo-600 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                </div>

                {/* Calculation summary banner */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-white dark:bg-[#172033] border border-zinc-200 dark:border-[#2f333e] p-3 rounded-2xl text-xs shadow-xs">
                  <div>
                    <span className="font-semibold text-zinc-600 dark:text-zinc-300">Valor de cada parcela: </span>
                    <strong className="text-indigo-600 dark:text-indigo-400 font-mono-numbers text-sm font-bold">
                      {formatCurrency(installmentValue)}
                    </strong>
                  </div>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-bold">
                    {getInstallmentDateSample()}
                  </span>
                </div>
              </motion.div>
            )}

            {/* Recurring Controls */}
            {isFixed && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="pt-3 border-t border-zinc-200/60 dark:border-white/10 flex flex-wrap items-center gap-2 sm:gap-3"
              >
                <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">
                  Frequência:
                </label>
                <div className="flex gap-2">
                  {(['mensal', 'semanal', 'anual'] as const).map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setRecurrence(freq)}
                      className={`text-xs font-semibold px-3.5 py-1.5 rounded-xl capitalize transition-all cursor-pointer ${
                        recurrence === freq
                          ? 'bg-purple-600 text-white shadow-md'
                          : 'bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#262a35]'
                      }`}
                    >
                      {freq}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

          </div>

          {/* Attachment / Receipt Upload Section */}
          <div>
            <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
              Comprovante / Recibo (Opcional)
            </label>
            
            {uploadError && (
              <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400 mb-2">
                {uploadError}
              </p>
            )}

            {isSafeRasterDataImage(attachment) ? (
              <div className="relative w-fit group">
                <img 
                  src={attachment} 
                  alt="Anexo" 
                  className="h-20 w-32 rounded-2xl object-cover border border-white/40 shadow-md" 
                />
                <button 
                  type="button" 
                  onClick={() => setAttachment('')}
                  className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 shadow-md hover:bg-rose-600 transition-all scale-90 group-hover:scale-100 cursor-pointer"
                  title="Remover Imagem"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Paperclip className="absolute left-3.5 top-3 w-4 h-4 text-zinc-400 pointer-events-none" />
                  <input 
                    value={attachment}
                    onChange={e => setAttachment(e.target.value)}
                    className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-2xl pl-9 pr-3 py-2.5 text-xs text-zinc-800 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs" 
                    placeholder="Link do recibo ou anotações..." 
                    disabled={isUploading}
                  />
                </div>
                
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                />
                <button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-[#262a35] rounded-2xl px-4 py-2.5 text-xs font-semibold transition-all shrink-0 cursor-pointer shadow-xs"
                  disabled={isUploading}
                  title="Anexar Comprovante / Foto"
                >
                  {isUploading ? (
                    <span className="animate-spin w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full" />
                  ) : (
                    <>
                      <Camera className="w-4 h-4 text-indigo-500 shrink-0" />
                      <span><span className="hidden sm:inline">Anexar </span>Foto</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Real-time Live Summary Card */}
          <div className="bg-zinc-900 dark:bg-[#0f1115] border border-zinc-800 dark:border-[#242730] text-white p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-400 uppercase tracking-wider font-semibold border-b border-white/10 pb-2">
              <span className="flex items-center gap-1.5 text-zinc-300">
                <Receipt className="w-3.5 h-3.5 text-indigo-400" /> Prévia do lançamento
              </span>
              <span className={isPaid ? 'text-emerald-400' : 'text-amber-400'}>
                {isPaid ? (isIncome ? 'Recebido' : 'Pago') : (isIncome ? 'A receber' : 'Pendente')}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-white truncate max-w-44 sm:max-w-60">
                  {description.trim() || (isIncome ? 'Descrição da receita' : 'Descrição da fatura')}
                </p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span 
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-md text-white"
                    style={{ backgroundColor: selectedCatObj.color }}
                  >
                    {selectedCatObj.label}
                  </span>
                  {selectedAccObj && (
                    <span className="text-[11px] text-zinc-400 font-medium truncate">
                      via {selectedAccObj.label}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className={`text-base sm:text-lg font-semibold font-mono-numbers ${isIncome ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isIncome ? '+' : '-'}{formatCurrency(installmentValue)}
                </p>
                {isInstallment && !isIncome && instCountNum > 1 && (
                  <p className="text-[10px] text-zinc-400 font-medium">
                    {currentInstNum}/{instCountNum} ({formatCurrency(amountNum)})
                  </p>
                )}
              </div>
            </div>
          </div>

        </form>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-5 bg-zinc-50 dark:bg-[#0f1115] border-t border-zinc-200 dark:border-[#242730] flex items-center justify-end gap-2.5 shrink-0">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-lg text-xs font-medium bg-white dark:bg-[#1a1d24] border border-zinc-200 dark:border-[#2a2e38] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer text-center"
          >
            Cancelar
          </button>

          <button 
            id="new-fatura-submit-btn"
            type="submit"
            form="new-fatura-form"
            className={`flex-[1.5] sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 active:scale-[0.98] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              isIncome
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            {isIncome ? 'Salvar receita' : 'Salvar fatura'}
            <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] bg-white/15 text-white rounded font-mono font-normal">
              Ctrl + ↵
            </kbd>
          </button>
        </div>

      </motion.div>
    </div>
  );
}
