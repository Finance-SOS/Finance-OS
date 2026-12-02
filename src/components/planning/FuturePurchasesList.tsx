import React from 'react';
import { ShoppingBag, Plus, Search } from 'lucide-react';
import { FuturePurchase, PurchasePriority, PurchaseStatus } from '../../types';
import { CustomSelect } from '../ui/CustomSelect';
import { FuturePurchaseCard } from './FuturePurchaseCard';

interface FuturePurchasesListProps {
  items: FuturePurchase[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: 'all' | PurchaseStatus;
  onStatusFilterChange: (value: 'all' | PurchaseStatus) => void;
  priorityFilter: 'all' | PurchasePriority;
  onPriorityFilterChange: (value: 'all' | PurchasePriority) => void;
  onNewPurchase: () => void;
  onToggleSimulation: (item: FuturePurchase) => void;
  onConvertPurchase: (item: FuturePurchase) => void;
  onPostponeOneMonth: (item: FuturePurchase) => void;
  onChangeStatus: (item: FuturePurchase, status: PurchaseStatus) => void;
  onEdit: (item: FuturePurchase) => void;
  onRequestDelete: (item: FuturePurchase) => void;
}

export function FuturePurchasesList({
  items,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  onNewPurchase,
  onToggleSimulation,
  onConvertPurchase,
  onPostponeOneMonth,
  onChangeStatus,
  onEdit,
  onRequestDelete,
}: FuturePurchasesListProps) {
  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200/80 dark:border-[#242730] rounded-2xl sm:rounded-2xl p-4 sm:p-6 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-5 border-b border-zinc-100 dark:border-[#242730]">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white tracking-tight">
            Lista de Compras Futuras & Desejos
          </h3>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-0.5">
            Ative ou desative itens na simulação para testar cenários ou converta em fatura real
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar compra..."
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] text-xs font-bold text-zinc-800 dark:text-zinc-200 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            {/* Status Filter */}
            <CustomSelect
              value={statusFilter}
              onChange={val => onStatusFilterChange(val as PurchaseStatus | 'all')}
              size="md"
              className="w-full sm:w-auto"
              menuMinWidth={185}
              options={[
                { value: 'planned', label: 'Planejadas', dotColor: '#6366f1' },
                { value: 'postponed', label: 'Adiadas', dotColor: '#f59e0b' },
                { value: 'purchased', label: 'Compradas', dotColor: '#10b981' },
                { value: 'all', label: 'Todos Status', dotColor: '#94a3b8' },
              ]}
            />

            {/* Priority Filter */}
            <CustomSelect
              value={priorityFilter}
              onChange={val => onPriorityFilterChange(val as PurchasePriority | 'all')}
              size="md"
              className="w-full sm:w-auto"
              menuMinWidth={195}
              options={[
                { value: 'all', label: 'Prioridades', dotColor: '#94a3b8' },
                { value: 'high', label: 'Alta Prioridade', dotColor: '#f43f5e' },
                { value: 'medium', label: 'Média', dotColor: '#f59e0b' },
                { value: 'low', label: 'Desejo', dotColor: '#10b981' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="py-14 text-center max-w-md mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto mb-3">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h4 className="text-base font-semibold text-zinc-900 dark:text-white">
            Nenhuma compra planejada encontrada
          </h4>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-1 mb-5">
            Adicione compras que você pretende fazer nos próximos meses para simular parcelas e descobrir o melhor mês para comprar sem apertar o orçamento.
          </p>
          <button
            type="button"
            onClick={onNewPurchase}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-2xl text-xs font-semibold uppercase tracking-wider shadow-md cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Primeira Compra Futura</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {items.map(item => (
            <FuturePurchaseCard
              key={item.id}
              item={item}
              onToggleSimulation={onToggleSimulation}
              onConvertPurchase={onConvertPurchase}
              onPostponeOneMonth={onPostponeOneMonth}
              onChangeStatus={onChangeStatus}
              onEdit={onEdit}
              onRequestDelete={onRequestDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
