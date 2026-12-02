import { formatCurrency } from '../../lib/utils';

export interface ExpenseSummaryMetricsData {
  total: number;
  paid: number;
  pending: number;
  totalCount: number;
  paidCount: number;
  pendingCount: number;
  paidPercentage: number;
  pendingPercentage: number;
}

interface ExpenseSummaryMetricsProps {
  metrics: ExpenseSummaryMetricsData;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
}

export function ExpenseSummaryMetrics({
  metrics,
  statusFilter,
  onStatusFilterChange,
}: ExpenseSummaryMetricsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5 print:hidden">
      {/* Card 1: Total Faturas */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'all'}
        onClick={() => onStatusFilterChange('all')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange('all');
          }
        }}
        className={`col-span-2 sm:col-span-1 card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'all'
            ? 'border-indigo-500 ring-2 ring-indigo-500/15'
            : 'border-zinc-200 dark:border-[#242730]'
        }`}
        title="Exibir todas as faturas"
      >
        <div className="flex sm:block items-baseline justify-between gap-2">
          <div className="flex items-center justify-between gap-2 sm:mb-2">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total em faturas</p>
            <span className="hidden sm:inline text-[11px] font-medium text-zinc-400 dark:text-zinc-500 font-mono-numbers">
              {metrics.totalCount}
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight">
            {formatCurrency(metrics.total)}
          </p>
        </div>
        <div className="mt-2 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
          <span>{metrics.totalCount} despesas no período</span>
          <span
            className={`font-medium ${
              statusFilter === 'all'
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-zinc-600 dark:text-zinc-300'
            }`}
          >
            {statusFilter === 'all' ? 'Ativo' : 'Mostrar todas'}
          </span>
        </div>
      </div>

      {/* Card 2: Pagas */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'paid'}
        onClick={() => onStatusFilterChange(statusFilter === 'paid' ? 'all' : 'paid')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange(statusFilter === 'paid' ? 'all' : 'paid');
          }
        }}
        className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'paid'
            ? 'border-emerald-500 ring-2 ring-emerald-500/15'
            : 'border-zinc-200 dark:border-[#242730]'
        }`}
        title="Filtrar faturas pagas"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Pagas</p>
            <span className="text-[10px] sm:text-[11px] font-medium text-emerald-700 dark:text-emerald-400 font-mono-numbers">
              {metrics.paidCount} ({metrics.paidPercentage.toFixed(0)}%)
            </span>
          </div>
          <p className="text-base sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers tracking-tight truncate">
            {formatCurrency(metrics.paid)}
          </p>
        </div>
        <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-1.5 sm:space-y-2">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, metrics.paidPercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate">{metrics.paidPercentage.toFixed(0)}% quitado</span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                statusFilter === 'paid'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {statusFilter === 'paid' ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>

      {/* Card 3: Pendentes */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'pending'}
        onClick={() => onStatusFilterChange(statusFilter === 'pending' ? 'all' : 'pending')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange(statusFilter === 'pending' ? 'all' : 'pending');
          }
        }}
        className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'pending'
            ? 'border-amber-500 ring-2 ring-amber-500/15'
            : 'border-zinc-200 dark:border-[#242730]'
        }`}
        title="Filtrar faturas pendentes"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Pendentes</p>
            <span className="text-[10px] sm:text-[11px] font-medium text-amber-700 dark:text-amber-400 font-mono-numbers">
              {metrics.pendingCount}
            </span>
          </div>
          <p className="text-base sm:text-2xl font-semibold text-amber-600 dark:text-amber-400 font-mono-numbers tracking-tight truncate">
            {formatCurrency(metrics.pending)}
          </p>
        </div>
        <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-1.5 sm:space-y-2">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, metrics.pendingPercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate">{metrics.pendingPercentage.toFixed(0)}% aberto</span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                statusFilter === 'pending'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {statusFilter === 'pending' ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface IncomeSummaryMetricsData {
  dueTotal: number;
  dueCount: number;
  upcomingTotal: number;
  upcomingCount: number;
  expectedTotal: number;
  totalCount: number;
  fixedCount: number;
  duePercentage: number;
  upcomingPercentage: number;
}

interface IncomeSummaryMetricsProps {
  metrics: IncomeSummaryMetricsData;
  statusFilter: 'all' | 'due' | 'upcoming';
  onStatusFilterChange: (status: 'all' | 'due' | 'upcoming') => void;
}

export function IncomeSummaryMetrics({
  metrics,
  statusFilter,
  onStatusFilterChange,
}: IncomeSummaryMetricsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5 print:hidden">
      {/* Card 1: Receitas Recebidas / Vencidas */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'due'}
        onClick={() => onStatusFilterChange(statusFilter === 'due' ? 'all' : 'due')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange(statusFilter === 'due' ? 'all' : 'due');
          }
        }}
        className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'due'
            ? 'border-emerald-500 ring-2 ring-emerald-500/15'
            : 'border-zinc-200 dark:border-[#242730]'
        }`}
        title="Filtrar apenas receitas já vencidas / recebidas"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">Recebidas</p>
            <span className="text-[10px] sm:text-[11px] font-medium text-emerald-700 dark:text-emerald-400 font-mono-numbers shrink-0">
              {metrics.dueCount} ({metrics.duePercentage.toFixed(0)}%)
            </span>
          </div>
          <p className="text-base sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers tracking-tight truncate">
            +{formatCurrency(metrics.dueTotal)}
          </p>
        </div>
        <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-1.5 sm:space-y-2">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, metrics.duePercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate">No saldo</span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                statusFilter === 'due'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {statusFilter === 'due' ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>

      {/* Card 2: Receitas A Vencer */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'upcoming'}
        onClick={() => onStatusFilterChange(statusFilter === 'upcoming' ? 'all' : 'upcoming')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange(statusFilter === 'upcoming' ? 'all' : 'upcoming');
          }
        }}
        className={`card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'upcoming'
            ? 'border-sky-500 ring-2 ring-sky-500/15'
            : 'border-zinc-200 dark:border-[#242730]'
        }`}
        title="Filtrar apenas receitas futuras que ainda vão vencer"
      >
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">A vencer</p>
            <span className="text-[10px] sm:text-[11px] font-medium text-sky-700 dark:text-sky-400 font-mono-numbers shrink-0">
              {metrics.upcomingCount} ({metrics.upcomingPercentage.toFixed(0)}%)
            </span>
          </div>
          <p className="text-base sm:text-2xl font-semibold text-sky-600 dark:text-sky-400 font-mono-numbers tracking-tight truncate">
            +{formatCurrency(metrics.upcomingTotal)}
          </p>
        </div>
        <div className="mt-2.5 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] space-y-1.5 sm:space-y-2">
          <div className="w-full h-1.5 bg-zinc-100 dark:bg-[#22252e] rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, metrics.upcomingPercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate">Agendadas</span>
            <span
              className={`font-medium shrink-0 ml-1 ${
                statusFilter === 'upcoming'
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {statusFilter === 'upcoming' ? 'Ativo' : 'Filtrar'}
            </span>
          </div>
        </div>
      </div>

      {/* Card 3: Total Previsto no Período */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={statusFilter === 'all'}
        onClick={() => onStatusFilterChange('all')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStatusFilterChange('all');
          }
        }}
        className={`col-span-2 sm:col-span-1 card-hover-fx bg-white dark:bg-[#13151a] border rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-pointer shadow-2xs ${
          statusFilter === 'all'
            ? 'border-teal-500 ring-2 ring-teal-500/15'
            : 'border-zinc-200 dark:border-[#242730]'
        }`}
        title="Exibir todas as receitas do período"
      >
        <div className="flex sm:block items-baseline justify-between gap-2">
          <div className="flex items-center justify-between gap-2 sm:mb-2">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Total previsto no período
            </p>
            <span className="hidden sm:inline text-[11px] font-medium text-zinc-400 dark:text-zinc-500 font-mono-numbers">
              {metrics.totalCount} {metrics.totalCount === 1 ? 'entrada' : 'entradas'}
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers tracking-tight">
            +{formatCurrency(metrics.expectedTotal)}
          </p>
        </div>
        <div className="mt-2 sm:mt-3.5 pt-2 sm:pt-2.5 border-t border-zinc-100 dark:border-[#20232b] flex items-center justify-between text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
          <span>
            {metrics.fixedCount > 0
              ? `${metrics.fixedCount} recorrente${metrics.fixedCount !== 1 ? 's' : ''} (${metrics.totalCount} total)`
              : `${metrics.totalCount} entrada${metrics.totalCount !== 1 ? 's' : ''} no período`}
          </span>
          <span
            className={`font-medium ${
              statusFilter === 'all'
                ? 'text-teal-600 dark:text-teal-400'
                : 'text-zinc-600 dark:text-zinc-300'
            }`}
          >
            {statusFilter === 'all' ? 'Todas' : 'Mostrar todas'}
          </span>
        </div>
      </div>
    </div>
  );
}
