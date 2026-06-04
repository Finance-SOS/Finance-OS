import React, { useState } from 'react';
import { Transaction, TransactionCategory, TransactionType } from '../types';
import { categoryLabels, categoryKeywords } from '../lib/constants';
import { getLocalISODate } from '../lib/utils';

interface NewTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
}

export function NewTransactionModal({ isOpen, onClose, onSave }: NewTransactionModalProps) {
  const [description, setDescription] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const type: TransactionType = 'expense';
  const [category, setCategory] = useState<TransactionCategory>('outros');
  const [date, setDate] = useState(getLocalISODate());
  const [isInstallment, setIsInstallment] = useState(false);
  const [isFixed, setIsFixed] = useState(false);
  const [totalInstallments, setTotalInstallments] = useState('2');
  const [currentInstallment, setCurrentInstallment] = useState('1');
  const [userSelectedCategory, setUserSelectedCategory] = useState(false);

  if (!isOpen) return null;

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
    };

    onSave(tx);
    onClose();
    
    // Reset form
    setDescription('');
    setTotalAmount('');
    setIsInstallment(false);
    setIsFixed(false);
    setTotalInstallments('2');
    setCurrentInstallment('1');
    setCategory('outros');
    setUserSelectedCategory(false);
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
        // If they delete the matching word, we could reset it, but maybe just leave it or set to outros
        setCategory('outros');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 dark:bg-slate-950/80 backdrop-blur-sm transition-colors overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 border border-transparent dark:border-slate-800 my-auto">
        
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white transition-colors">Nova Compra</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 transition-colors">Descrição</label>
            <input 
              required
              value={description}
              onChange={handleDescriptionChange}
              className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-800 dark:text-white transition-colors outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" 
              placeholder="Ex: Supermercado" 
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 transition-colors">Valor Total</label>
              <div className="relative">
                <span className="absolute left-4 top-2.5 text-slate-400">R$</span>
                <input 
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={totalAmount}
                  onChange={e => setTotalAmount(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-slate-800 dark:text-white transition-colors outline-none focus:border-emerald-500" 
                  placeholder="0.00" 
                />
              </div>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 transition-colors">Data</label>
              <input 
                required
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-800 dark:text-white transition-colors outline-none focus:border-emerald-500" 
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 transition-colors">Categoria</label>
            <select 
              value={category}
              onChange={e => {
                setCategory(e.target.value as TransactionCategory);
                setUserSelectedCategory(true);
              }}
              className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-800 dark:text-white transition-colors outline-none focus:border-emerald-500"
            >
              {Object.entries(categoryLabels).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 transition-colors">
              <div className="flex flex-col gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={isInstallment}
                    onChange={e => { setIsInstallment(e.target.checked); if(e.target.checked) setIsFixed(false); }}
                    className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 bg-white" 
                  />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 transition-colors">Compra Parcelada</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={isFixed}
                    onChange={e => { setIsFixed(e.target.checked); if(e.target.checked) setIsInstallment(false); }}
                    className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500 bg-white" 
                  />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 transition-colors">Despesa Fixa / Recorrente</span>
                </label>
              </div>

              {isInstallment && (
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700/50 animate-in slide-in-from-top-2">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1.5 shadow-sm max-w-[200px]">
                      <div className="flex items-center">
                        <button 
                          type="button" 
                          onClick={() => setCurrentInstallment(Math.max(1, (parseInt(currentInstallment) || 1) - 1).toString())}
                          className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors font-medium text-lg leading-none"
                        >
                          -
                        </button>
                        <input 
                          type="number" 
                          min="1"
                          max={totalInstallments}
                          value={currentInstallment}
                          onChange={e => setCurrentInstallment(e.target.value)}
                          className="w-8 bg-transparent text-center text-sm font-bold text-slate-800 dark:text-white outline-none focus:text-emerald-600 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                        />
                        <button 
                          type="button" 
                          onClick={() => setCurrentInstallment(Math.min((parseInt(totalInstallments) || 2), (parseInt(currentInstallment) || 1) + 1).toString())}
                          className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors font-medium text-lg leading-none"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-slate-400 font-medium text-sm">de</span>
                      <div className="flex items-center">
                        <button 
                          type="button" 
                          onClick={() => {
                            const newVal = Math.max(2, (parseInt(totalInstallments) || 2) - 1).toString();
                            setTotalInstallments(newVal);
                            if ((parseInt(currentInstallment) || 1) > parseInt(newVal)) {
                              setCurrentInstallment(newVal);
                            }
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors font-medium text-lg leading-none"
                        >
                          -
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
                          className="w-8 bg-transparent text-center text-sm font-bold text-slate-800 dark:text-white outline-none focus:text-emerald-600 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                        />
                        <button 
                          type="button" 
                          onClick={() => setTotalInstallments(((parseInt(totalInstallments) || 2) + 1).toString())}
                          className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors font-medium text-lg leading-none"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 text-right">
                      <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-0.5">Valor da Parcela</p>
                      <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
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
            className="w-full mt-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors"
          >
            Salvar Fatura
          </button>
        </form>

      </div>
    </div>
  );
}
