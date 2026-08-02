import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, TransactionCategory, TransactionType, PaymentMethod } from '../types';
import { categoryKeywords } from '../lib/constants';
import { useSettings } from '../lib/settings';
import { getLocalISODate, formatCurrency } from '../lib/utils';
import { compressImage } from '../lib/imageUtils';
import { 
  Camera, 
  X, 
  Minus, 
  Plus, 
  TrendingDown, 
  TrendingUp, 
  Calendar, 
  CreditCard, 
  Tag, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Receipt, 
  Repeat, 
  Layers, 
  Paperclip,
  Check,
  AlertCircle
} from 'lucide-react';

interface NewTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
}

export function NewTransactionModal({ isOpen, onClose, onSave }: NewTransactionModalProps) {
  const [description, setDescription] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<TransactionCategory>('outros');
  const [date, setDate] = useState(getLocalISODate());
  const [isPaid, setIsPaid] = useState(true);
  const [isInstallment, setIsInstallment] = useState(false);
  const [isFixed, setIsFixed] = useState(false);
  const [recurrence, setRecurrence] = useState<'mensal' | 'semanal' | 'anual'>('mensal');
  const [totalInstallments, setTotalInstallments] = useState('2');
  const [currentInstallment, setCurrentInstallment] = useState('1');
  const [userSelectedCategory, setUserSelectedCategory] = useState(false);
  const [autoDetected, setAutoDetected] = useState(false);
  const [account, setAccount] = useState<PaymentMethod | ''>('');
  const [attachment, setAttachment] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { categories: customCats, accounts: customAccs } = useSettings();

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Por favor, envie apenas imagens (PNG, JPG, WEBP).');
      return;
    }

    try {
      setIsUploading(true);
      const base64 = await compressImage(file);
      setAttachment(base64);
    } catch (err) {
      console.error('Failed to compress image:', err);
      alert('Falha ao processar a imagem.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDescription(val);
    
    if (!userSelectedCategory) {
      const lowerVal = val.toLowerCase();
      let foundCategory = false;
      for (const [cat, keywords] of Object.entries(categoryKeywords)) {
        if (keywords.some(kw => lowerVal.includes(kw))) {
          setCategory(cat as TransactionCategory);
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
    setDate(getLocalISODate(d));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = parseFloat(totalAmount.replace(',', '.'));
    if (isNaN(amountNum) || amountNum <= 0) return;

    let finalAmount = amountNum;
    let finalTotalAmount = amountNum;
    let finalCurrent = 1;
    let finalTotalInst = 1;

    if (isInstallment && type === 'expense') {
      const instCount = Math.max(1, parseInt(totalInstallments) || 1);
      const currInst = Math.max(1, parseInt(currentInstallment) || 1);
      finalAmount = amountNum / instCount;
      finalCurrent = currInst;
      finalTotalInst = instCount;
    }

    const tx: Transaction = {
      id: Math.random().toString(36).substring(2, 9),
      description: description.trim() || 'Fatura sem título',
      amount: finalAmount,
      totalAmount: finalTotalAmount,
      currentInstallment: finalCurrent,
      totalInstallments: finalTotalInst,
      type,
      category,
      date,
      isFixed,
      isPaid,
      recurrence: isFixed ? recurrence : undefined,
      account: account || undefined,
      attachment: attachment.trim() || undefined,
    };

    onSave(tx);
    onClose();
    
    // Reset form
    resetForm();
  };

  const resetForm = () => {
    setDescription('');
    setTotalAmount('');
    setType('expense');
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
  };

  const amountNum = parseFloat(totalAmount.replace(',', '.')) || 0;
  const instCountNum = parseInt(totalInstallments) || 1;
  const currentInstNum = parseInt(currentInstallment) || 1;
  const installmentValue = isInstallment && instCountNum > 0 ? amountNum / instCountNum : amountNum;
  
  const selectedCatObj = customCats.find(c => c.id === category) || { label: category, color: '#6b7280' };
  const selectedAccObj = customAccs.find(a => a.id === account);

  // Future installment date calculation sample
  const getInstallmentDateSample = () => {
    if (!date) return '';
    const [y, m, d] = date.split('-').map(Number);
    const startDate = new Date(y, m - 1, d);
    const endDate = new Date(y, m - 1 + (instCountNum - currentInstNum), d);
    const format = (dt: Date) => dt.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
    return `Início: ${format(startDate)} • Término: ${format(endDate)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 dark:bg-zinc-950/85 backdrop-blur-md transition-all overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        className="relative modal-content bg-white dark:bg-zinc-900 rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 my-auto flex flex-col max-h-[90vh]"
      >
        
        {/* Dynamic Header */}
        <div className={`relative px-6 py-5 border-b transition-colors duration-300 ${
          type === 'expense' 
            ? 'bg-gradient-to-r from-rose-500/10 via-pink-500/5 to-transparent border-rose-100 dark:border-rose-950/40' 
            : 'bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-emerald-100 dark:border-emerald-950/40'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-sm transition-all duration-300 ${
                type === 'expense'
                  ? 'bg-rose-500 text-white shadow-rose-500/20'
                  : 'bg-emerald-500 text-white shadow-emerald-500/20'
              }`}>
                {type === 'expense' ? <TrendingDown className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                  Nova Fatura
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400">
                    {type === 'expense' ? 'Despesa' : 'Receita'}
                  </span>
                </h2>
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Preencha os detalhes abaixo para lançar no seu controle
                </p>
              </div>
            </div>
            
            <button 
              onClick={onClose} 
              type="button"
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-zinc-800/80 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-all"
              title="Fechar (ESC)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form id="new-fatura-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          
          {/* Type Switcher Pills */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100/80 dark:bg-zinc-800/60 p-1.5 rounded-2xl border border-slate-200/60 dark:border-zinc-700/50">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 ${
                type === 'expense' 
                  ? 'bg-white dark:bg-zinc-900 text-rose-600 dark:text-rose-400 shadow-md shadow-rose-500/10 border border-rose-200/50 dark:border-rose-900/40 font-extrabold' 
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <TrendingDown className="w-4 h-4" />
              Despesa (Saída)
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 ${
                type === 'income' 
                  ? 'bg-white dark:bg-zinc-900 text-emerald-600 dark:text-emerald-400 shadow-md shadow-emerald-500/10 border border-emerald-200/50 dark:border-emerald-900/40 font-extrabold' 
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Receita (Entrada)
            </button>
          </div>

          {/* Amount Section */}
          <div className="bg-slate-50/70 dark:bg-zinc-950/40 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                Valor Total {isInstallment && type === 'expense' && '(Compra Completa)'}
              </label>
              
              {/* Quick Add Presets */}
              <div className="flex items-center gap-1">
                {[10, 50, 100, 500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleQuickAdd(preset)}
                    className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 border border-slate-200 dark:border-zinc-700/60 transition-colors"
                    title={`Adicionar +R$ ${preset}`}
                  >
                    +{preset}
                  </button>
                ))}
                {totalAmount && (
                  <button
                    type="button"
                    onClick={() => setTotalAmount('')}
                    className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 hover:bg-rose-100 transition-colors"
                  >
                    Limpar
                  </button>
                )}
              </div>
            </div>

            <div className="relative flex items-center">
              <span className={`absolute left-4 font-black text-xl sm:text-2xl transition-colors ${
                type === 'expense' ? 'text-rose-500 dark:text-rose-400' : 'text-emerald-500 dark:text-emerald-400'
              }`}>
                R$
              </span>
              <input 
                required
                type="number"
                step="0.01"
                min="0.01"
                value={totalAmount}
                onChange={e => setTotalAmount(e.target.value)}
                className={`w-full bg-white dark:bg-zinc-900 border-2 rounded-2xl pl-12 pr-4 py-3.5 text-2xl sm:text-3xl font-black font-mono-numbers transition-all outline-none shadow-sm ${
                  type === 'expense' 
                    ? 'border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10' 
                    : 'border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10'
                }`} 
                placeholder="0,00" 
              />
            </div>
          </div>

          {/* Description & Category */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                  Descrição da Fatura
                </label>
                {autoDetected && !userSelectedCategory && (
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                    <Sparkles className="w-3 h-3" /> Categoria Sugerida
                  </span>
                )}
              </div>
              <input 
                required
                value={description}
                onChange={handleDescriptionChange}
                className="w-full bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white transition-all outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 placeholder:text-slate-400" 
                placeholder="Ex: Supermercado, Aluguel, Uber, Salário..." 
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Category Dropdown with Color Pill */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                  Categoria
                </label>
                <div className="relative flex items-center">
                  <span 
                    className="absolute left-3.5 w-3 h-3 rounded-full shrink-0 shadow-xs" 
                    style={{ backgroundColor: selectedCatObj.color }}
                  />
                  <select 
                    value={category}
                    onChange={e => {
                      setCategory(e.target.value as TransactionCategory);
                      setUserSelectedCategory(true);
                      setAutoDetected(false);
                    }}
                    className="w-full bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl pl-9 pr-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 transition-all outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 cursor-pointer"
                  >
                    {customCats.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Payment Account/Method */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                  Método / Conta
                </label>
                <div className="relative flex items-center">
                  <CreditCard className="absolute left-3.5 w-4 h-4 text-slate-400" />
                  <select 
                    value={account}
                    onChange={e => setAccount(e.target.value as PaymentMethod)}
                    className="w-full bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl pl-9 pr-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 transition-all outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="">Não informado</option>
                    {customAccs.map(acc => (
                      <option key={acc.id} value={acc.id}>{acc.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Date & Payment Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Data da Fatura
                </label>
                <div className="flex gap-1">
                  <button 
                    type="button" 
                    onClick={() => handleSetQuickDate('today')}
                    className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Hoje
                  </button>
                  <span className="text-[10px] text-slate-300 dark:text-zinc-700">•</span>
                  <button 
                    type="button" 
                    onClick={() => handleSetQuickDate('yesterday')}
                    className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Ontem
                  </button>
                </div>
              </div>
              <input 
                required
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 transition-all outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500" 
              />
            </div>

            {/* Status Toggle (Pago vs Pendente) */}
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                Status de Pagamento
              </label>
              <div className="flex bg-slate-100/80 dark:bg-zinc-800/60 p-1 rounded-xl border border-slate-200/60 dark:border-zinc-700/50">
                <button
                  type="button"
                  onClick={() => setIsPaid(true)}
                  className={`flex-1 py-1.5 px-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    isPaid 
                      ? 'bg-emerald-500 text-white shadow-xs' 
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Pago
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaid(false)}
                  className={`flex-1 py-1.5 px-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    !isPaid 
                      ? 'bg-amber-500 text-white shadow-xs' 
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  Pendente
                </button>
              </div>
            </div>
          </div>

          {/* Advanced Switches: Installments & Recurring */}
          <div className="bg-slate-50 dark:bg-zinc-800/40 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-4 transition-all">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Installment Checkbox */}
              {type === 'expense' && (
                <label className="flex items-center gap-2.5 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={isInstallment}
                    onChange={e => { 
                      setIsInstallment(e.target.checked); 
                      if (e.target.checked) setIsFixed(false); 
                    }}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 bg-white dark:bg-zinc-800" 
                  />
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs font-bold text-slate-700 dark:text-zinc-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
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
                  className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500 bg-white dark:bg-zinc-800" 
                />
                <div className="flex items-center gap-1.5">
                  <Repeat className="w-4 h-4 text-purple-500" />
                  <span className="text-xs font-bold text-slate-700 dark:text-zinc-200 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    Fatura Recorrente / Fixa
                  </span>
                </div>
              </label>
            </div>

            {/* Installment Detailed Controls */}
            {isInstallment && type === 'expense' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="pt-3 border-t border-slate-200 dark:border-zinc-700/60 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  
                  {/* Presets */}
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-bold text-slate-400 dark:text-zinc-500 mr-1">Rápido:</span>
                    {[2, 3, 6, 10, 12, 24].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          setTotalInstallments(num.toString());
                          if (parseInt(currentInstallment) > num) setCurrentInstallment(num.toString());
                        }}
                        className={`text-[11px] font-bold px-2 py-1 rounded-lg border transition-all ${
                          instCountNum === num
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:bg-slate-100'
                        }`}
                      >
                        {num}x
                      </button>
                    ))}
                  </div>

                  {/* Steppers */}
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl p-1 shadow-xs">
                      <span className="text-[10px] font-extrabold uppercase px-2 text-slate-400">Parcela:</span>
                      <button 
                        type="button" 
                        onClick={() => setCurrentInstallment(Math.max(1, currentInstNum - 1).toString())}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-slate-800 dark:text-white">
                        {currentInstNum}
                      </span>
                      <button 
                        type="button" 
                        onClick={() => setCurrentInstallment(Math.min(instCountNum, currentInstNum + 1).toString())}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl p-1 shadow-xs">
                      <span className="text-[10px] font-extrabold uppercase px-2 text-slate-400">Total:</span>
                      <button 
                        type="button" 
                        onClick={() => {
                          const newVal = Math.max(2, instCountNum - 1).toString();
                          setTotalInstallments(newVal);
                          if (currentInstNum > parseInt(newVal)) setCurrentInstallment(newVal);
                        }}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-slate-800 dark:text-white">
                        {instCountNum}x
                      </span>
                      <button 
                        type="button" 
                        onClick={() => setTotalInstallments((instCountNum + 1).toString())}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                </div>

                {/* Calculation summary banner */}
                <div className="flex items-center justify-between bg-indigo-50/70 dark:bg-indigo-950/40 p-3 rounded-xl border border-indigo-100 dark:border-indigo-900/50 text-xs">
                  <div>
                    <span className="font-semibold text-slate-600 dark:text-zinc-300">Valor de cada parcela: </span>
                    <strong className="text-indigo-600 dark:text-indigo-400 font-mono-numbers text-sm">
                      {formatCurrency(installmentValue)}
                    </strong>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400">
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
                className="pt-3 border-t border-slate-200 dark:border-zinc-700/60 flex items-center gap-3"
              >
                <label className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                  Frequência:
                </label>
                <div className="flex gap-2">
                  {(['mensal', 'semanal', 'anual'] as const).map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setRecurrence(freq)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-lg border capitalize transition-all ${
                        recurrence === freq
                          ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                          : 'bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:bg-slate-100'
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
            <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
              Comprovante / Recibo (Opcional)
            </label>
            
            {attachment && attachment.startsWith('data:image') ? (
              <div className="relative w-fit group">
                <img 
                  src={attachment} 
                  alt="Anexo" 
                  className="h-20 w-32 rounded-xl object-cover border border-slate-200 dark:border-zinc-700 shadow-xs" 
                />
                <button 
                  type="button" 
                  onClick={() => setAttachment('')}
                  className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 shadow-md hover:bg-rose-600 transition-all scale-90 group-hover:scale-100"
                  title="Remover Imagem"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Paperclip className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input 
                    value={attachment}
                    onChange={e => setAttachment(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 dark:text-white transition-colors outline-none focus:border-indigo-500" 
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
                  className="flex items-center gap-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shrink-0"
                  disabled={isUploading}
                  title="Anexar Comprovante / Foto"
                >
                  {isUploading ? (
                    <span className="animate-spin w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full" />
                  ) : (
                    <>
                      <Camera className="w-4 h-4 text-indigo-500" />
                      Anexar Foto
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Real-time Fatura Live Summary Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-4 rounded-2xl shadow-xl space-y-2 border border-slate-800">
            <div className="flex items-center justify-between text-[11px] text-slate-400 uppercase tracking-widest font-bold border-b border-slate-800 pb-2">
              <span className="flex items-center gap-1.5 text-indigo-400">
                <Receipt className="w-3.5 h-3.5" /> Prévia do Lançamento
              </span>
              <span>{isPaid ? '✓ Pago' : '⏳ Pendente'}</span>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div>
                <p className="font-extrabold text-sm text-white truncate max-w-[240px]">
                  {description.trim() || 'Descrição da fatura'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span 
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: selectedCatObj.color }}
                  >
                    {selectedCatObj.label}
                  </span>
                  {selectedAccObj && (
                    <span className="text-[10px] text-slate-400 font-medium">
                      via {selectedAccObj.label}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right">
                <p className={`text-lg font-black font-mono-numbers ${
                  type === 'expense' ? 'text-rose-400' : 'text-emerald-400'
                }`}>
                  {type === 'expense' ? '-' : '+'}{formatCurrency(installmentValue)}
                </p>
                {isInstallment && instCountNum > 1 && (
                  <p className="text-[10px] text-slate-400 font-bold">
                    Parcela {currentInstNum} de {instCountNum} (Total {formatCurrency(amountNum)})
                  </p>
                )}
              </div>
            </div>
          </div>

        </form>

        {/* Footer Actions */}
        <div className="p-4 sm:p-6 bg-slate-50/80 dark:bg-zinc-950/60 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-end gap-3 shrink-0">
          <button 
            type="button"
            onClick={onClose}
            className="px-5 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-zinc-400 hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-all"
          >
            Cancelar
          </button>

          <button 
            id="new-fatura-submit-btn"
            type="submit"
            form="new-fatura-form"
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/25 ring-1 ring-white/20"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            Salvar Fatura
            <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] bg-white/20 text-white rounded font-mono font-normal">
              Ctrl + ↵
            </kbd>
          </button>
        </div>

      </motion.div>
    </div>
  );
}
