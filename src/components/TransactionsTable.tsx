import { useState, useMemo, useEffect } from 'react';
import { animate, stagger } from 'animejs';
import { Transaction } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { categoryLabels } from '../lib/constants';
import { ArrowUpDown, ArrowDown, ArrowUp, Pencil, Trash2, Utensils, Car, Home, Film, HeartPulse, GraduationCap, CircleEllipsis, Repeat } from 'lucide-react';

const getCategoryIcon = (category: string) => {
  switch(category) {
    case 'alimentacao': return <Utensils className="w-4 h-4 text-orange-500" />;
    case 'transporte': return <Car className="w-4 h-4 text-blue-500" />;
    case 'moradia': return <Home className="w-4 h-4 text-violet-500" />;
    case 'lazer': return <Film className="w-4 h-4 text-pink-500" />;
    case 'saude': return <HeartPulse className="w-4 h-4 text-indigo-500" />;
    case 'educacao': return <GraduationCap className="w-4 h-4 text-amber-500" />;
    default: return <CircleEllipsis className="w-4 h-4 text-gray-500" />;
  }
};

interface TransactionsTableProps {
  transactions: Transaction[];
  onUpdate: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}

export function TransactionsTable({ transactions, onUpdate, onDelete }: TransactionsTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Transaction, direction: 'asc' | 'desc' } | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  
  // Edited state
  const [editDate, setEditDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editTotalAmount, setEditTotalAmount] = useState('');
  const [editCurrentInst, setEditCurrentInst] = useState('');
  const [editTotalInst, setEditTotalInst] = useState('');
  const [editIsFixed, setEditIsFixed] = useState(false);

  const handleEditClick = (tx: Transaction) => {
    setEditingId(tx.id);
    setEditDate(tx.date);
    setEditDescription(tx.description);
    setEditCategory(tx.category);
    setEditAmount(tx.amount.toFixed(2));
    setEditTotalAmount((tx.totalAmount || tx.amount).toFixed(2));
    setEditCurrentInst(tx.currentInstallment?.toString() || '1');
    setEditTotalInst(tx.totalInstallments?.toString() || '1');
    setEditIsFixed(tx.isFixed || false);
  };

  const handleSave = (tx: Transaction) => {
    const updatedAmount = parseFloat(editAmount);
    const updatedTotalAmount = parseFloat(editTotalAmount);
    const updatedCurrentInst = parseInt(editCurrentInst);
    const updatedTotalInst = parseInt(editTotalInst);

    if (isNaN(updatedAmount) || isNaN(updatedTotalAmount) || !editDescription.trim() || !editDate) return;

    onUpdate({
      ...tx,
      date: editDate,
      description: editDescription.trim(),
      category: editCategory as any,
      amount: updatedAmount,
      totalAmount: updatedTotalAmount,
      currentInstallment: isNaN(updatedCurrentInst) ? 1 : updatedCurrentInst,
      totalInstallments: isNaN(updatedTotalInst) ? 1 : updatedTotalInst,
      isFixed: editIsFixed,
    });
    setEditingId(null);
  };

  const sortedTransactions = useMemo(() => {
    let sortableItems = [...transactions];
    
    sortableItems.sort((a, b) => {
      // Always put fixed transactions at the top
      if (a.isFixed && !b.isFixed) return -1;
      if (!a.isFixed && b.isFixed) return 1;

      if (sortConfig !== null) {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];
        
        if (aValue == null) aValue = '';
        if (bValue == null) bValue = '';

        // For string comparisons, make it case insensitive where appropriate
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
      } else {
        // Default sort by date if no sort config
        if (a.date < b.date) return 1;
        if (a.date > b.date) return -1;
      }
      return 0;
    });
    
    return sortableItems;
  }, [transactions, sortConfig]);

  const requestSort = (key: keyof Transaction) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const renderSortIcon = (columnKey: keyof Transaction) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return <ArrowUpDown className="w-3 h-3 ml-1 inline-block opacity-40 group-hover:opacity-100 transition-opacity" />;
    }
    return sortConfig.direction === 'asc' 
      ? <ArrowUp className="w-3 h-3 ml-1 inline-block" /> 
      : <ArrowDown className="w-3 h-3 ml-1 inline-block" />;
  };

  useEffect(() => {
    animate('.transaction-row', {
      translateX: [-20, 0],
      opacity: [0, 1],
      duration: 500,
      easing: 'easeOutQuart',
      delay: stagger(50)
    });
  }, [sortedTransactions]);

  if (transactions.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-[1.25rem] p-8 text-center transition-colors">
        <p className="text-zinc-500 dark:text-zinc-400">Nenhuma fatura encontrada.</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-zinc-900 shadow-[0_1px_3px_rgba(0,0,0,0.05)] border border-zinc-200 dark:border-zinc-800 rounded-[1.25rem] transition-colors w-full flex flex-col overflow-hidden">
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap md:whitespace-normal">
          <thead className="hidden md:table-header-group bg-zinc-50 dark:bg-zinc-800/90 backdrop-blur border-b border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors" onClick={() => requestSort('date')}>
                Data {renderSortIcon('date')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors" onClick={() => requestSort('description')}>
                Descrição {renderSortIcon('description')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors" onClick={() => requestSort('category')}>
                Categoria {renderSortIcon('category')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px]">Parcela Atual</th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors" onClick={() => requestSort('amount')}>
                Valor Parcela {renderSortIcon('amount')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors" onClick={() => requestSort('totalAmount')}>
                Valor Total {renderSortIcon('totalAmount')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 block md:table-row-group">
            {sortedTransactions.map(tx => {
              const isEditing = editingId === tx.id;
              
              return (
                <tr 
                  key={tx.id} 
                  className={`transaction-row hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors flex flex-col md:table-row border-b border-zinc-200 dark:border-zinc-800 md:border-b-0 py-3 md:py-0 ${
                    tx.isFixed ? 'border-l-4 border-l-purple-500 bg-purple-50/50 dark:bg-purple-900/10 dark:border-l-purple-600' :
                    tx.totalInstallments && tx.totalInstallments > 1 
                      ? 'border-l-4 border-l-blue-500 bg-blue-50/50 dark:bg-blue-900/10 dark:border-l-blue-600' 
                      : 'border-l-4 border-l-transparent'
                  }`}
                >
                  {isEditing ? (
                    <>
                      <td className="px-4 py-2 md:px-3 md:py-3 flex flex-col md:table-cell gap-1 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Data</span>
                        <input 
                          type="date"
                          className="w-full md:w-28 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-xs outline-none"
                          value={editDate} onChange={e => setEditDate(e.target.value)}
                        />
                      </td>
                      <td className="px-4 py-2 md:px-3 md:py-3 flex flex-col md:table-cell gap-1 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Descrição</span>
                        <div className="flex flex-col gap-2 w-full">
                          <input 
                            type="text" 
                            className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-xs outline-none"
                            value={editDescription} onChange={e => setEditDescription(e.target.value)}
                          />
                          <label className="flex items-center gap-1 cursor-pointer w-fit">
                            <input 
                              type="checkbox" 
                              checked={editIsFixed}
                              onChange={e => {
                                setEditIsFixed(e.target.checked);
                                if(e.target.checked) {
                                  setEditTotalInst('1');
                                  setEditCurrentInst('1');
                                  setEditTotalAmount(editAmount);
                                }
                              }}
                              className="w-3 h-3 text-purple-600 rounded border-zinc-300 focus:ring-purple-500 bg-white"
                            />
                            <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">Fixo</span>
                          </label>
                        </div>
                      </td>
                      <td className="px-4 py-2 md:px-3 md:py-3 flex flex-col md:table-cell gap-1 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Categoria</span>
                        <select 
                          className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-xs outline-none"
                          value={editCategory} onChange={e => setEditCategory(e.target.value)}
                        >
                          {Object.entries(categoryLabels).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2 md:px-6 md:py-3 flex flex-col md:table-cell gap-1 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Parcelas</span>
                        <div className="flex items-center gap-1 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded p-1 w-max">
                          <div className="flex items-center">
                            <button
                              type="button"
                              onClick={() => setEditCurrentInst(Math.max(1, (parseInt(editCurrentInst) || 1) - 1).toString())}
                              className="w-5 h-5 flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-600 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors font-medium text-sm leading-none"
                            >
                              -
                            </button>
                            <input 
                              type="number" 
                              className="w-8 bg-transparent text-center text-xs font-bold text-zinc-800 dark:text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              value={editCurrentInst} onChange={e => setEditCurrentInst(e.target.value)} min="1"
                              max={editTotalInst}
                            />
                            <button
                              type="button"
                              onClick={() => setEditCurrentInst(Math.min((parseInt(editTotalInst) || 2), (parseInt(editCurrentInst) || 1) + 1).toString())}
                              className="w-5 h-5 flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-600 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors font-medium text-sm leading-none"
                            >
                              +
                            </button>
                          </div>
                          <span className="text-zinc-400 font-medium text-[10px] mx-1">de</span>
                          <div className="flex items-center">
                            <button
                              type="button"
                              onClick={() => {
                                const newVal = Math.max(1, (parseInt(editTotalInst) || 1) - 1).toString();
                                setEditTotalInst(newVal);
                                if ((parseInt(editCurrentInst) || 1) > parseInt(newVal)) {
                                  setEditCurrentInst(newVal);
                                }
                                const amt = parseFloat(editAmount);
                                if (!isNaN(amt)) setEditTotalAmount((amt * parseInt(newVal)).toFixed(2));
                              }}
                              className="w-5 h-5 flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-600 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors font-medium text-sm leading-none"
                            >
                              -
                            </button>
                            <input 
                              type="number" 
                              className="w-8 bg-transparent text-center text-xs font-bold text-zinc-800 dark:text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              value={editTotalInst} onChange={e => {
                                const val = e.target.value;
                                setEditTotalInst(val);
                                const inst = parseInt(val) || 1;
                                if (parseInt(editCurrentInst) > inst) {
                                  setEditCurrentInst(inst.toString());
                                }
                                const amt = parseFloat(editAmount);
                                if (!isNaN(amt)) setEditTotalAmount((amt * inst).toFixed(2));
                              }} min="1"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const newVal = ((parseInt(editTotalInst) || 1) + 1).toString();
                                setEditTotalInst(newVal);
                                const amt = parseFloat(editAmount);
                                if (!isNaN(amt)) setEditTotalAmount((amt * parseInt(newVal)).toFixed(2));
                              }}
                              className="w-5 h-5 flex items-center justify-center rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-600 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors font-medium text-sm leading-none"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2 md:px-6 md:py-3 flex flex-col md:table-cell gap-1 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Valor Parcela</span>
                        <div className="relative">
                          <span className="absolute left-2 top-1.5 text-zinc-400 text-xs">R$</span>
                          <input 
                            type="number" step="0.01" className="w-full md:w-28 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded pl-7 pr-2 py-1 text-xs outline-none"
                            value={editAmount} onChange={e => {
                              const val = e.target.value;
                              setEditAmount(val);
                              const amt = parseFloat(val);
                              const inst = parseInt(editTotalInst) || 1;
                              if (!isNaN(amt)) {
                                setEditTotalAmount((amt * inst).toFixed(2));
                              }
                            }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-2 md:px-6 md:py-3 flex flex-col md:table-cell gap-1 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Valor Total</span>
                        <div className="relative">
                          <span className="absolute left-2 top-1.5 text-zinc-400 text-xs">R$</span>
                          <input 
                            type="number" step="0.01" className="w-full md:w-28 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded pl-7 pr-2 py-1 text-xs outline-none"
                            value={editTotalAmount} onChange={e => {
                              const val = e.target.value;
                              setEditTotalAmount(val);
                              const total = parseFloat(val);
                              const inst = parseInt(editTotalInst) || 1;
                              if (!isNaN(total)) {
                                setEditAmount((total / inst).toFixed(2));
                              }
                            }}
                          />
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-2 md:px-6 md:py-4 flex justify-between items-center md:table-cell font-medium text-zinc-600 dark:text-zinc-300 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Data</span>
                        <span className="text-right md:text-left">{formatDate(tx.date)}</span>
                      </td>
                      <td className="px-4 py-2 md:px-6 md:py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center md:table-cell font-bold text-zinc-800 dark:text-white border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500 mb-1 sm:mb-0">Descrição</span>
                        <div className="flex items-center gap-2 justify-end md:justify-start">
                          <span className="text-right md:text-left whitespace-normal break-words">{tx.description}</span>
                          {tx.isFixed && <span className="flex items-center justify-center text-purple-600 bg-purple-100 dark:text-purple-400 dark:bg-purple-900/30 p-1 rounded-full" title="Despesa Fixa"><Repeat className="w-3.5 h-3.5" /></span>}
                        </div>
                      </td>
                      <td className="px-4 py-2 md:px-6 md:py-4 flex justify-between items-center md:table-cell text-zinc-500 dark:text-zinc-400 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Categoria</span>
                        <div className="flex items-center gap-2 justify-end md:justify-start">
                          {getCategoryIcon(tx.category)}
                          <span>{categoryLabels[tx.category] || tx.category}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2 md:px-6 md:py-4 flex justify-between items-center md:table-cell font-medium text-zinc-600 dark:text-zinc-300 border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Parcela Atual</span>
                        <span className="text-right md:text-left">{tx.totalInstallments && tx.totalInstallments > 1 
                          ? `${tx.currentInstallment} / ${tx.totalInstallments}` 
                          : '-'}</span>
                      </td>
                      <td className="px-4 py-2 md:px-6 md:py-4 flex justify-between items-center md:table-cell font-bold text-zinc-800 dark:text-white border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Valor Parcela</span>
                        <span className="text-right md:text-left">{formatCurrency(tx.amount)}</span>
                      </td>
                      <td className="px-4 py-2 md:px-6 md:py-4 flex justify-between items-center md:table-cell font-bold text-zinc-800 dark:text-white border-b md:border-none border-zinc-100 dark:border-zinc-800">
                        <span className="md:hidden font-bold uppercase text-[10px] text-zinc-500">Valor Total</span>
                        <span className="text-right md:text-left">{formatCurrency(tx.totalAmount || tx.amount)}</span>
                      </td>
                    </>
                  )}
                  
                  <td className="px-4 py-3 md:px-6 md:py-4 flex justify-end items-center md:table-cell mt-1 md:mt-0">
                    {isEditing ? (
                      <div className="flex justify-end gap-2 w-full md:w-auto">
                        <button onClick={() => setEditingId(null)} className="text-xs font-bold text-zinc-500 hover:text-zinc-700 px-3 py-2 md:py-1.5 rounded-lg transition-colors flex-1 md:flex-none text-center bg-zinc-100 dark:bg-zinc-800 md:bg-transparent">
                          Cancelar
                        </button>
                        <button onClick={() => handleSave(tx)} className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-2 md:py-1.5 rounded-lg transition-colors flex-1 md:flex-none text-center">
                          Salvar
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-3 w-full md:w-auto">
                        <button onClick={() => handleEditClick(tx)} className="flex-1 md:flex-none flex justify-center items-center py-2 md:py-0 bg-zinc-100 dark:bg-zinc-800 md:bg-transparent rounded-lg text-zinc-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors" title="Editar">
                          <Pencil className="w-4 h-4 mr-2 md:mr-0" /> <span className="md:hidden text-xs font-semibold">Editar</span>
                        </button>
                        <button onClick={() => setDeleteTx(tx)} className="flex-1 md:flex-none flex justify-center items-center py-2 md:py-0 bg-red-50 dark:bg-red-900/20 md:bg-transparent rounded-lg text-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Excluir">
                          <Trash2 className="w-4 h-4 mr-2 md:mr-0" /> <span className="md:hidden text-xs font-semibold">Excluir</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="flex flex-col md:table-footer-group bg-zinc-50 dark:bg-zinc-800/50 sticky bottom-0 z-10 border-t border-zinc-200 dark:border-zinc-800 shadow-[0_-1px_3px_rgba(0,0,0,0.05)] p-4 md:p-0">
            <tr className="flex flex-col md:table-row gap-2 md:gap-0">
              <td colSpan={4} className="hidden md:table-cell px-6 py-4 font-bold text-zinc-800 dark:text-white text-right">
                Total do Mês:
              </td>
              <td className="md:hidden flex justify-between items-center font-bold text-zinc-800 dark:text-white text-sm">
                <span>Total Mês (Parcela):</span>
                <span className="text-indigo-600 dark:text-indigo-400">{formatCurrency(sortedTransactions.reduce((acc, tx) => acc + tx.amount, 0))}</span>
              </td>
              <td className="md:hidden flex justify-between items-center font-bold text-zinc-800 dark:text-white text-sm">
                <span>Total Mês (Integral):</span>
                <span>{formatCurrency(sortedTransactions.reduce((acc, tx) => acc + (tx.totalAmount || tx.amount), 0))}</span>
              </td>

              <td className="hidden md:table-cell px-6 py-4 font-bold text-indigo-600 dark:text-indigo-400">
                {formatCurrency(sortedTransactions.reduce((acc, tx) => acc + tx.amount, 0))}
              </td>
              <td className="hidden md:table-cell px-6 py-4 font-bold text-zinc-800 dark:text-white">
                {formatCurrency(sortedTransactions.reduce((acc, tx) => acc + (tx.totalAmount || tx.amount), 0))}
              </td>
              <td className="hidden md:table-cell"></td>
            </tr>
          </tfoot>
        </table>
      </div>
      
      {deleteTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 dark:bg-zinc-950/80 backdrop-blur-sm transition-colors">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 max-w-sm w-full shadow-xl relative animate-in fade-in zoom-in-95 duration-200 border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">Confirmar Exclusão</h3>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-6">
              Tem certeza que deseja excluir a fatura <b className="text-zinc-700 dark:text-zinc-300">{deleteTx.description}</b>? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setDeleteTx(null)}
                className="px-4 py-2 text-sm font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  onDelete(deleteTx.id);
                  setDeleteTx(null);
                }}
                className="px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
