import { Calendar, ChevronLeftIcon, ChevronRightIcon, RotateCcw } from 'lucide-react';
import { CustomSelect } from '../ui/CustomSelect';
import type { ViewMode } from './headerUtils';

interface PeriodSelectorProps {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  selectedMonth: number;
  selectedYear: number;
  months: string[];
  isCurrentMonthActive: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onResetToCurrentMonth?: () => void;
  customStartDate: string;
  setCustomStartDate: (date: string) => void;
  customEndDate: string;
  setCustomEndDate: (date: string) => void;
}

export function PeriodSelector({
  viewMode,
  setViewMode,
  selectedMonth,
  selectedYear,
  months,
  isCurrentMonthActive,
  onPrevMonth,
  onNextMonth,
  onResetToCurrentMonth,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
}: PeriodSelectorProps) {
  return (
    <div
      data-tour="period-selector"
      className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto"
    >
      <CustomSelect
        value={viewMode}
        onChange={(val) => setViewMode(val as ViewMode)}
        icon={<Calendar className="w-3.5 h-3.5" />}
        size="md"
        variant="glass"
        className={viewMode === 'month' ? 'w-32 sm:w-auto shrink-0' : 'flex-1 sm:flex-initial'}
        menuMinWidth={195}
        options={[
          { value: 'month', label: 'Mensal' },
          { value: '7days', label: 'Últimos 7 dias' },
          { value: '30days', label: 'Últimos 30 dias' },
          { value: 'custom', label: 'Personalizado' },
        ]}
      />

      {viewMode === 'month' && (
        <div className="flex-1 sm:flex-initial flex items-center justify-between gap-0.5 bg-white/12 border border-white/22 backdrop-blur-md rounded-full p-1 min-w-0 text-white">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Mês anterior"
            className="w-7 h-7 flex items-center justify-center hover:bg-white/15 rounded-full transition-colors text-white/85 hover:text-white cursor-pointer shrink-0"
          >
            <ChevronLeftIcon className="w-4 h-4" />
          </button>

          <span className="flex-1 sm:w-32 text-center text-xs font-medium capitalize text-white whitespace-nowrap truncate select-none px-1">
            {months[selectedMonth]} {selectedYear}
          </span>

          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Próximo mês"
            className="w-7 h-7 flex items-center justify-center hover:bg-white/15 rounded-full transition-colors text-white/85 hover:text-white cursor-pointer shrink-0"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </button>

          {!isCurrentMonthActive && onResetToCurrentMonth && (
            <button
              type="button"
              onClick={onResetToCurrentMonth}
              className="mr-0.5 px-2.5 py-1 rounded-full bg-white/18 hover:bg-white/28 text-white text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Voltar para o mês atual"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Hoje</span>
            </button>
          )}
        </div>
      )}

      {viewMode === 'custom' && (
        <div className="w-full sm:w-auto grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-1.5 sm:gap-2 bg-white/12 border border-white/22 backdrop-blur-md rounded-full px-3.5 py-1.5 text-white">
          <input
            type="date"
            aria-label="Data inicial do período"
            value={customStartDate}
            onChange={(e) => setCustomStartDate(e.target.value)}
            className="min-w-0 bg-transparent text-[11px] sm:text-xs font-medium outline-none text-white cursor-pointer scheme-dark"
          />
          <span className="text-white/60 text-[11px] sm:text-xs">até</span>
          <input
            type="date"
            aria-label="Data final do período"
            value={customEndDate}
            onChange={(e) => setCustomEndDate(e.target.value)}
            className="min-w-0 bg-transparent text-[11px] sm:text-xs font-medium outline-none text-white cursor-pointer scheme-dark"
          />
        </div>
      )}
    </div>
  );
}
