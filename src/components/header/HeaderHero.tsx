import { useEffect, useRef } from 'react';
import { animate } from 'animejs';
import { ArrowUpRight, Landmark, Pencil, PlusIcon } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { useAnimatedNumber } from '../../hooks/useAnime';
import { prefersReducedMotion, pulseElement } from '../../lib/animeEffects';
import type { AppTab, ViewMode } from './headerUtils';
import { SyncStatusIndicator } from './SyncStatusIndicator';
import { PeriodSelector } from './PeriodSelector';
import { MaskedTextReveal } from '../ui/MaskedTextReveal';

interface HeaderHeroProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;
  isDatabaseConnected: boolean;
  isLoading?: boolean;
  showCashSkeleton?: boolean;
  isOfflineCacheMode?: boolean;
  formattedDate: string;
  currentCashBalance: number;
  onEditCashBalance?: () => void;
  title: string;
  subtitle: string;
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
  onOpenNewTransaction: (type?: 'expense' | 'income') => void;
}

export function HeaderHero({
  currentTab,
  setCurrentTab,
  isDatabaseConnected,
  isLoading = false,
  showCashSkeleton = false,
  isOfflineCacheMode = false,
  formattedDate,
  currentCashBalance,
  onEditCashBalance,
  title,
  subtitle,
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
  onOpenNewTransaction,
}: HeaderHeroProps) {
  const headingRef = useRef<HTMLDivElement>(null);
  const animatedCashBalance = useAnimatedNumber(currentCashBalance, { duration: 580 });

  useEffect(() => {
    const el = headingRef.current;
    if (!el || prefersReducedMotion()) return;
    const anim = animate(el, {
      opacity: [0, 1],
      translateY: [8, 0],
      duration: 460,
      ease: 'outQuint',
    });
    return () => {
      anim.cancel();
    };
  }, [currentTab]);

  return (
    <div className="w-full max-w-340 mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-5 sm:pt-3 sm:pb-6">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-4">
        {/* Left: Live Status Pill + Mobile/Tablet Caixa Pill + Airy Title + Greeting */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <SyncStatusIndicator
              isDatabaseConnected={isDatabaseConnected}
              isConnecting={isLoading}
              isOfflineCacheMode={isOfflineCacheMode}
              formattedDate={formattedDate}
            />

            <button
              type="button"
              data-tour="cash-pill"
              onClick={() => (onEditCashBalance ? onEditCashBalance() : setCurrentTab('overview'))}
              disabled={showCashSkeleton}
              title={
                showCashSkeleton
                  ? 'Aguardando conexão com o banco de dados'
                  : 'Clique para editar o saldo atual (Caixa)'
              }
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/16 hover:bg-white/26 border border-white/25 backdrop-blur-md text-[11px] transition-colors cursor-pointer disabled:cursor-wait group"
            >
              <Landmark
                className={`w-3 h-3 shrink-0 ${
                  showCashSkeleton
                    ? 'text-white/60'
                    : currentCashBalance >= 0
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                }`}
              />
              <span className="text-white/75 font-medium">Caixa:</span>
              {showCashSkeleton ? (
                <span
                  aria-hidden="true"
                  className="inline-block w-16 h-3 rounded-full skeleton-shimmer-glass"
                />
              ) : (
                <span
                  className={`font-semibold font-mono-numbers ${
                    currentCashBalance >= 0 ? 'text-white' : 'text-rose-200'
                  }`}
                >
                  {formatCurrency(animatedCashBalance)}
                </span>
              )}
              {!showCashSkeleton && onEditCashBalance && (
                <Pencil className="w-2.5 h-2.5 text-white/60 group-hover:text-white transition-colors shrink-0" />
              )}
            </button>
          </div>

          <div ref={headingRef}>
            <MaskedTextReveal
              text={title}
              as="h1"
              className="mt-2.5 text-[28px] sm:text-[38px] font-normal tracking-tight leading-[1.08] text-white"
              delayStep={50}
              duration={580}
            />
            <p className="text-xs sm:text-[13.5px] text-white/75 mt-1.5 max-w-2xl">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Right: Period Controls + Signature Pill Actions */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full xl:w-auto xl:justify-end">
          {currentTab !== 'settings' && currentTab !== 'savings' && (
            <PeriodSelector
              viewMode={viewMode}
              setViewMode={setViewMode}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              months={months}
              isCurrentMonthActive={isCurrentMonthActive}
              onPrevMonth={onPrevMonth}
              onNextMonth={onNextMonth}
              onResetToCurrentMonth={onResetToCurrentMonth}
              customStartDate={customStartDate}
              setCustomStartDate={setCustomStartDate}
              customEndDate={customEndDate}
              setCustomEndDate={setCustomEndDate}
            />
          )}

          {/* Signature Velora Action Pills */}
          <div
            data-tour="quick-actions"
            className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto"
          >
            <button
              type="button"
              onClick={(e) => {
                pulseElement(e.currentTarget, 'pop');
                onOpenNewTransaction('income');
              }}
              className="flex items-center justify-center gap-1.5 bg-white/12 hover:bg-white/22 hover:-translate-y-0.5 border border-white/25 text-white backdrop-blur-md px-4 h-10 rounded-full font-medium text-xs transition-all cursor-pointer whitespace-nowrap"
              title="Registrar nova receita"
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>Nova Receita</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                pulseElement(e.currentTarget, 'pop');
                onOpenNewTransaction('expense');
              }}
              className="flex items-center justify-between sm:justify-center gap-2.5 bg-white hover:bg-slate-50 hover:-translate-y-0.5 text-indigo-900 pl-4 pr-1.5 h-10 rounded-full font-semibold text-xs shadow-lg shadow-black/10 transition-all cursor-pointer whitespace-nowrap active:scale-[0.98]"
              title="Registrar nova fatura"
            >
              <span>Nova Fatura</span>
              <span className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <PlusIcon className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
