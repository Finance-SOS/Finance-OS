import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { CustomSelect } from '../ui/CustomSelect';

interface TablePaginationProps {
  totalItems: number;
  pageSize: number;
  currentPage: number;
  totalPages: number;
  onPageSizeChange: (size: number) => void;
  onPageChange: (page: number) => void;
}

export const TablePagination: React.FC<TablePaginationProps> = ({
  totalItems,
  pageSize,
  currentPage,
  totalPages,
  onPageSizeChange,
  onPageChange,
}) => {
  if (totalItems === 0) return null;

  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-row flex-wrap items-center justify-between gap-2.5 text-xs font-bold text-slate-600 dark:text-zinc-400 print:hidden shadow-xs">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <span className="text-[11px] sm:text-xs">Mostrar:</span>
        <CustomSelect
          value={pageSize}
          onChange={(val) => {
            onPageSizeChange(Number(val));
            onPageChange(1);
          }}
          size="xs"
          menuMinWidth={150}
          options={[
            { value: 15, label: '15 / pág.' },
            { value: 25, label: '25 / pág.' },
            { value: 50, label: '50 / pág.' },
            { value: 100, label: '100 / pág.' },
            { value: -1, label: `Todas (${totalItems})` },
          ]}
        />
        <span className="hidden sm:inline text-slate-400 dark:text-zinc-500 font-medium">
          | Exibindo {pageSize <= 0 ? totalItems : Math.min((currentPage - 1) * pageSize + 1, totalItems)} - {pageSize <= 0 ? totalItems : Math.min(currentPage * pageSize, totalItems)} de {totalItems}
        </span>
      </div>

      {pageSize > 0 && totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(1)}
            className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-100 dark:hover:bg-slate-700"
            title="Primeira Página"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-100 dark:hover:bg-slate-700"
            title="Página Anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 text-xs font-black text-slate-800 dark:text-zinc-200 font-mono-numbers">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-100 dark:hover:bg-slate-700"
            title="Próxima Página"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(totalPages)}
            className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-slate-700 dark:text-zinc-300 shadow-xs hover:bg-slate-100 dark:hover:bg-slate-700"
            title="Última Página"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
