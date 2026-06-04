import { useState, useMemo } from 'react';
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
    case 'saude': return <HeartPulse className="w-4 h-4 text-emerald-500" />;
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
    setEditAmount(tx.amount.toString());
    setEditTotalAmount(tx.totalAmount?.toString() || tx.amount.toString());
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

  if (transactions.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[1.25rem] p-8 text-center transition-colors">
        <p className="text-slate-500 dark:text-slate-400">Nenhuma fatura encontrada.</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.05)] border border-slate-200 dark:border-slate-800 rounded-[1.25rem] transition-colors w-full h-full flex flex-col flex-1 overflow-hidden">
      <div className="overflow-auto flex-1 relative h-full">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 dark:bg-slate-800/90 backdrop-blur border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-slate-700 dark:hover:text-slate-200 transition-colors" onClick={() => requestSort('date')}>
                Data {renderSortIcon('date')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-slate-700 dark:hover:text-slate-200 transition-colors" onClick={() => requestSort('description')}>
                Descrição {renderSortIcon('description')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-slate-700 dark:hover:text-slate-200 transition-colors" onClick={() => requestSort('category')}>
                Categoria {renderSortIcon('category')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px]">Parcela Atual</th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-slate-700 dark:hover:text-slate-200 transition-colors" onClick={() => requestSort('amount')}>
                Valor Parcela {renderSortIcon('amount')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] cursor-pointer group hover:text-slate-700 dark:hover:text-slate-200 transition-colors" onClick={() => requestSort('totalAmount')}>
                Valor Total {renderSortIcon('totalAmount')}
              </th>
              <th className="px-6 py-4 font-bold uppercase tracking-wider text-[10px] text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {sortedTransactions.map(tx => {
              const isEditing = editingId === tx.id;
              
              return (
                <tr 
                  key={tx.id} 
                  className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                    tx.isFixed ? 'border-l-4 border-l-purple-500 bg-purple-50/50 dark:bg-purple-900/10 dark:border-l-purple-600' :
                    tx.totalInstallments && tx.totalInstallments > 1 
                      ? 'border-l-4 border-l-blue-500 bg-blue-50/50 dark:bg-blue-900/10 dark:border-l-blue-600' 
                      : 'border-l-4 border-l-transparent'
                  }`}
                >
                  {isEditing ? (
                    <>
                      <td className="px-3 py-3">
                        <input 
                          type="date"
                          className="w-28 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none"
                          value={editDate} onChange={e => setEditDate(e.target.value)}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col gap-2">
                          <input 
                            type="text" 
                            className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none"
                            value={editDescription} onChange={e => setEditDescription(e.target.value)}
                          />
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={editIsFixed}
                              onChange={e => {
                                setEditIsFixed(e.target.checked);
                                if(e.target.checked) {
                                  setEditTotalInst('1');
                                  setEditCurrentInst('1');
                                }
                              }}
                              className="w-3 h-3 text-purple-600 rounded border-slate-300 focus:ring-purple-500 bg-white"
                            />
                            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Fixo</span>
                          </label>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <select 
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none"
                          value={editCategory} onChange={e => setEditCategory(e.target.value)}
                        >
                          {Object.entries(categoryLabels).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded p-1 w-max">
                          <div className="flex items-center">
                            <button
                              type="button"
                              onClick={() => setEditCurrentInst(Math.max(1, (parseInt(editCurrentInst) || 1) - 1).toString())}
                              className="w-5 h-5 flex items-center justify-center rounded bg-slate-200 dark:bg-slate-800 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors font-medium text-sm leading-none"
                            >
                              -
                            </button>
                            <input 
                              type="number" 
                              className="w-8 bg-transparent text-center text-xs font-bold text-slate-800 dark:text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              value={editCurrentInst} onChange={e => setEditCurrentInst(e.target.value)} min="1"
                              max={editTotalInst}
                            />
                            <button
                              type="button"
                              onClick={() => setEditCurrentInst(Math.min((parseInt(editTotalInst) || 2), (parseInt(editCurrentInst) || 1) + 1).toString())}
                              className="w-5 h-5 flex items-center justify-center rounded bg-slate-200 dark:bg-slate-800 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors font-medium text-sm leading-none"
                            >
                              +
                            </button>
                          </div>
                          <span className="text-slate-400 font-medium text-[10px] mx-1">de</span>
                          <div className="flex items-center">
                            <button
                              type="button"
                              onClick={() => {
                                const newVal = Math.max(1, (parseInt(editTotalInst) || 1) - 1).toString();
                                setEditTotalInst(newVal);
                                if ((parseInt(editCurrentInst) || 1) > parseInt(newVal)) {
                                  setEditCurrentInst(newVal);
                                }
                              }}
                              className="w-5 h-5 flex items-center justify-center rounded bg-slate-200 dark:bg-slate-800 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors font-medium text-sm leading-none"
                            >
                              -
                            </button>
                            <input 
                              type="number" 
                              className="w-8 bg-transparent text-center text-xs font-bold text-slate-800 dark:text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              value={editTotalInst} onChange={e => {
                                setEditTotalInst(e.target.value);
                                if (parseInt(editCurrentInst) > parseInt(e.target.value)) {
                                  setEditCurrentInst(e.target.value);
                                }
                              }} min="1"
                            />
                            <button
                              type="button"
                              onClick={() => setEditTotalInst(((parseInt(editTotalInst) || 1) + 1).toString())}
                              className="w-5 h-5 flex items-center justify-center rounded bg-slate-200 dark:bg-slate-800 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors font-medium text-sm leading-none"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <input 
                          type="number" step="0.01" className="w-24 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none"
                          value={editAmount} onChange={e => setEditAmount(e.target.value)}
                        />
                      </td>
                      <td className="px-6 py-3">
                        <input 
                          type="number" step="0.01" className="w-24 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none"
                          value={editTotalAmount} onChange={e => setEditTotalAmount(e.target.value)}
                        />
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-6 py-4 font-medium text-slate-600 dark:text-slate-300">
                        {formatDate(tx.date)}
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-800 dark:text-white">
                        <div className="flex items-center gap-2">
                          <span>{tx.description}</span>
                          {tx.isFixed && <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-purple-600 bg-purple-100 dark:text-purple-400 dark:bg-purple-900/30 px-2 py-0.5 rounded-full"><Repeat className="w-3 h-3" /> Fixo</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-2">
                          {getCategoryIcon(tx.category)}
                          <span>{categoryLabels[tx.category] || tx.category}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-600 dark:text-slate-300">
                        {tx.totalInstallments && tx.totalInstallments > 1 
                          ? `${tx.currentInstallment} / ${tx.totalInstallments}` 
                          : '-'}
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-800 dark:text-white">
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-800 dark:text-white">
                        {formatCurrency(tx.totalAmount || tx.amount)}
                      </td>
                    </>
                  )}
                  
                  <td className="px-6 py-4 text-right">
                    {isEditing ? (
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setEditingId(null)} className="text-xs font-bold text-slate-500 hover:text-slate-700 px-3 py-1.5 rounded-lg transition-colors">
                          Cancelar
                        </button>
                        <button onClick={() => handleSave(tx)} className="text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg transition-colors">
                          Salvar
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-3">
                        <button onClick={() => handleEditClick(tx)} className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors" title="Editar">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteTx(tx)} className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Excluir">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="bg-slate-50 dark:bg-slate-800/50 sticky bottom-0 z-10 border-t border-slate-200 dark:border-slate-800 shadow-[0_-1px_3px_rgba(0,0,0,0.05)]">
            <tr>
              <td colSpan={4} className="px-6 py-4 font-bold text-slate-800 dark:text-white text-right">
                Total do Mês:
              </td>
              <td className="px-6 py-4 font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(sortedTransactions.reduce((acc, tx) => acc + tx.amount, 0))}
              </td>
              <td className="px-6 py-4 font-bold text-slate-800 dark:text-white">
                {formatCurrency(sortedTransactions.reduce((acc, tx) => acc + (tx.totalAmount || tx.amount), 0))}
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
      
      {deleteTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm transition-colors">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full shadow-xl relative animate-in fade-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Confirmar Exclusão</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              Tem certeza que deseja excluir a fatura <b className="text-slate-700 dark:text-slate-300">{deleteTx.description}</b>? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setDeleteTx(null)}
                className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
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
