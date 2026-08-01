import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, TransactionCategory, TransactionType, PaymentMethod } from '../types';
import { categoryKeywords } from '../lib/constants';
import { getCategories, getAccounts } from '../lib/settings';
import { getLocalISODate } from '../lib/utils';
import { compressImage } from '../lib/imageUtils';
import { Camera, Paperclip, X, Minus, Plus } from 'lucide-react';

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
  const [isInstallment, setIsInstallment] = useState(false);
  const [isFixed, setIsFixed] = useState(false);
  const [totalInstallments, setTotalInstallments] = useState('2');
  const [currentInstallment, setCurrentInstallment] = useState('1');
  const [userSelectedCategory, setUserSelectedCategory] = useState(false);
  const [account, setAccount] = useState<PaymentMethod | ''>('');
  const [attachment, setAttachment] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const customCats = getCategories();
  const customAccs = getAccounts();

  // Animation handled by framer-motion

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Por favor, envie apenas imagens (PNG, JPG, etc).');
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const amountNum = parseFloat(totalAmount.replace(',', '.'));
    if (isNaN(amountNum) || amountNum <= 0) return;

    let finalAmount = amountNum;
    let finalTotalAmount = amountNum;
    let finalCurrent = 1;
    let finalTotalInst = 1;

    if (isInstallment && type === 'expense') {
      const instCount = parseInt(totalInstallments);
      const currInst = parseInt(currentInstallment);
      if (instCount > 0) {
         finalAmount = amountNum / instCount;
         finalCurrent = currInst > 0 ? currInst : 1;
         finalTotalInst = instCount;
      }
    }

    const tx: Transaction = {
      id: Math.random().toString(36).substring(2, 9),
      description,
      amount: finalAmount,
      totalAmount: finalTotalAmount,
      currentInstallment: finalCurrent,
      totalInstallments: finalTotalInst,
      type,
      category,
      date,
      isFixed,
      account: account || undefined,
      attachment: attachment.trim() || undefined,
    };

    onSave(tx);
    onClose();
    
    // Reset form
    setDescription('');
    setTotalAmount('');
    setType('expense');
    setIsInstallment(false);
    setIsFixed(false);
    setTotalInstallments('2');
    setCurrentInstallment('1');
    setCategory('outros');
    setUserSelectedCategory(false);
    setAccount('');
    setAttachment('');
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
          break;
        }
      }
      if (!foundCategory && category !== 'outros') {
        setCategory('outros');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-zinc-950/80 backdrop-blur-md transition-colors overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ type: "spring", stiffness: 350, damping: 28 }}
        className="modal-content bg-white dark:bg-zinc-900 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative border border-slate-200/80 dark:border-zinc-800 my-auto"
      >
        
        <div className="flex justify-between items-center mb-6 border-b border-slate-100 dark:border-zinc-800/80 pb-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">Nova Transação</h2>
            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-0.5">Registre uma nova entrada ou saída</p>
          </div>
          <button 
            onClick={onClose} 
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex bg-slate-100/80 dark:bg-zinc-800/80 p-1.5 rounded-2xl border border-slate-200/60 dark:border-zinc-700/60">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all ${type === 'expense' ? 'bg-white dark:bg-zinc-900 text-rose-600 dark:text-rose-400 shadow-sm border border-slate-200/60 dark:border-zinc-700/60' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'}`}
            >
              Despesa
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all ${type === 'income' ? 'bg-white dark:bg-zinc-900 text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-200/60 dark:border-zinc-700/60' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'}`}
            >
              Receita
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">Descrição</label>
            <input 
              required
              value={description}
              onChange={handleDescriptionChange}
              className="w-full bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white transition-all outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 placeholder:text-slate-400" 
              placeholder="Ex: Supermercado, Aluguel, Salário..." 
            />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">Valor Total</label>
              <div className="relative">
                <span className={`absolute left-3.5 top-2.5 font-bold text-base transition-colors ${type === 'expense' ? 'text-rose-500 dark:text-rose-400' : 'text-emerald-500 dark:text-emerald-400'}`}>R$</span>
                <input 
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={totalAmount}
                  onChange={e => setTotalAmount(e.target.value)}
                  className={`w-full bg-slate-100/60 dark:bg-zinc-950/60 border-2 border-slate-200/80 dark:border-zinc-800 rounded-xl pl-10 pr-3 py-2.5 text-lg font-bold font-mono-numbers transition-all outline-none shadow-inner ${type === 'expense' ? 'text-rose-600 dark:text-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20' : 'text-emerald-600 dark:text-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'}`} 
                  placeholder="0,00" 
                />
              </div>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">Data</label>
              <input 
                required
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 transition-all outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500" 
              />
            </div>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">Categoria</label>
              <select 
                value={category}
                onChange={e => {
                  setCategory(e.target.value as TransactionCategory);
                  setUserSelectedCategory(true);
                }}
                className="w-full bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 transition-all outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 cursor-pointer"
              >
                {customCats.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.label}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">Método de Pgto</label>
              <select 
                value={account}
                onChange={e => setAccount(e.target.value as PaymentMethod)}
                className="w-full bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 transition-all outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 cursor-pointer"
              >
                <option value="">Não informado</option>
                {customAccs.map(acc => (
                  <option key={acc.id} value={acc.id}>{acc.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5 transition-colors">Anotações ou Comprovante (Opcional)</label>
            
            {attachment && attachment.startsWith('data:image') ? (
              <div className="relative w-fit">
                <img src={attachment} alt="Anexo" className="h-24 rounded-lg object-cover border border-zinc-200 dark:border-zinc-700" />
                <button 
                  type="button" 
                  onClick={() => setAttachment('')}
                  className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 shadow-sm hover:bg-rose-600 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input 
                  value={attachment}
                  onChange={e => setAttachment(e.target.value)}
                  className="flex-1 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-800 dark:text-white transition-colors outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500" 
                  placeholder="Ex: Link ou anotação" 
                  disabled={isUploading}
                />
                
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
                  className="flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 rounded-xl px-4 transition-colors shrink-0"
                  disabled={isUploading}
                  title="Anexar Comprovante/Recibo"
                >
                  {isUploading ? <span className="animate-spin text-lg leading-none w-5 h-5 flex items-center justify-center">⍥</span> : <Camera className="w-5 h-5" />}
                </button>
              </div>
            )}
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800/30 p-4 rounded-xl border border-zinc-200 dark:border-zinc-700/50 transition-colors">
              <div className="flex flex-col gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={isInstallment}
                    onChange={e => { setIsInstallment(e.target.checked); if(e.target.checked) setIsFixed(false); }}
                    className="w-4 h-4 text-indigo-600 rounded border-zinc-300 focus:ring-indigo-500 bg-white" 
                  />
                  <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 transition-colors">Compra Parcelada</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={isFixed}
                    onChange={e => { setIsFixed(e.target.checked); if(e.target.checked) setIsInstallment(false); }}
                    className="w-4 h-4 text-purple-600 rounded border-zinc-300 focus:ring-purple-500 bg-white" 
                  />
                  <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 transition-colors">Despesa Fixa / Recorrente</span>
                </label>
              </div>

              {isInstallment && (
                <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-700/50 animate-in slide-in-from-top-2">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-700 rounded-2xl px-3 py-2 shadow-sm max-w-[240px]">
                      <div className="flex items-center gap-1">
                        <button 
                          type="button" 
                          onClick={() => setCurrentInstallment(Math.max(1, (parseInt(currentInstallment) || 1) - 1).toString())}
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-white dark:bg-zinc-800 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors shadow-sm border border-zinc-200 dark:border-zinc-700"
                        >
                          <Minus className="w-5 h-5" />
                        </button>
                        <input 
                          type="number" 
                          min="1"
                          max={totalInstallments}
                          value={currentInstallment}
                          onChange={e => setCurrentInstallment(e.target.value)}
                          className="w-10 bg-transparent text-center text-base font-bold text-zinc-800 dark:text-white outline-none focus:text-indigo-600 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                        />
                        <button 
                          type="button" 
                          onClick={() => setCurrentInstallment(Math.min((parseInt(totalInstallments) || 2), (parseInt(currentInstallment) || 1) + 1).toString())}
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-white dark:bg-zinc-800 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors shadow-sm border border-zinc-200 dark:border-zinc-700"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                      <span className="text-zinc-400 font-medium text-sm px-1">de</span>
                      <div className="flex items-center gap-1">
                        <button 
                          type="button" 
                          onClick={() => {
                            const newVal = Math.max(2, (parseInt(totalInstallments) || 2) - 1).toString();
                            setTotalInstallments(newVal);
                            if ((parseInt(currentInstallment) || 1) > parseInt(newVal)) {
                              setCurrentInstallment(newVal);
                            }
                          }}
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-white dark:bg-zinc-800 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors shadow-sm border border-zinc-200 dark:border-zinc-700"
                        >
                          <Minus className="w-5 h-5" />
                        </button>
                        <input 
                          type="number" 
                          min="2"
                          value={totalInstallments}
                          onChange={e => {
                            setTotalInstallments(e.target.value);
                            if (parseInt(currentInstallment) > parseInt(e.target.value)) {
                              setCurrentInstallment(e.target.value);
                            }
                          }}
                          className="w-10 bg-transparent text-center text-base font-bold text-zinc-800 dark:text-white outline-none focus:text-indigo-600 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                        />
                        <button 
                          type="button" 
                          onClick={() => setTotalInstallments(((parseInt(totalInstallments) || 2) + 1).toString())}
                          className="w-8 h-8 flex items-center justify-center rounded-xl bg-white dark:bg-zinc-800 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors shadow-sm border border-zinc-200 dark:border-zinc-700"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 text-right">
                      <p className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-0.5">Valor da Parcela</p>
                      <p className={`text-base font-bold transition-colors ${type === 'expense' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {totalAmount && parseInt(totalInstallments) > 0 && !isNaN(parseFloat(totalAmount.replace(',', '.'))) 
                          ? (parseFloat(totalAmount.replace(',', '.')) / parseInt(totalInstallments)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) 
                          : 'R$ 0,00'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

          <button 
            type="submit"
            className="w-full mt-3 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] text-white rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-md shadow-indigo-500/20 ring-1 ring-white/20"
          >
            Salvar Fatura
          </button>
        </form>

      </motion.div>
    </div>
  );
}
