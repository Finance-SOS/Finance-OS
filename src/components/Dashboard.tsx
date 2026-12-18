import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Transaction } from '../types';
import { getLocalISODate } from '../lib/utils';
import { expandAndDeduplicateOccurrences, isIncomeDue, getDueAlerts, type DueAlertsResult } from '../lib/dateUtils';
import {
  useSettings,
  usePreferences,
  getCategoryLabel,
  getCategoryColor,
  resolveCategoryKey,
  getCategoryBudget,
  getBudgets,
} from '../lib/settings';

import { CashFlowHero } from './dashboard/CashFlowHero';
import { UpcomingBillsAlert } from './dashboard/UpcomingBillsAlert';
import { UpcomingIncomesAlert } from './dashboard/UpcomingIncomesAlert';
import { AccountsBalanceCard } from './dashboard/AccountsBalanceCard';
import { FoldersSummaryCard } from './dashboard/FoldersSummaryCard';
import { DashboardKPIs } from './dashboard/DashboardKPIs';
import { BudgetMonitoringWidget } from './dashboard/BudgetMonitoringWidget';
import { VeloraTopBento, SemesterFlowCard } from './dashboard/DashboardCharts';
import { TopExpensesCard } from './dashboard/TopExpensesCard';
import { InstallmentsTimelineCard } from './dashboard/InstallmentsTimelineCard';

import type { ViewMode } from './Header';

interface DashboardProps {
  transactions: Transaction[];
  filteredTransactions: Transaction[];
  currentMonthIncome?: number;
  baseMonthIncome?: number;
  previousMonthsCarryover?: number;
  currentMonthExpense: number;
  currentMonthBalance?: number;
  previousMonthsAverageExpense: number;
  selectedMonth: number;
  selectedYear: number;
  viewMode?: ViewMode;
  customStartDate?: string;
  customEndDate?: string;
  onNavigateToTransactions?: (filters?: { status?: string; category?: string; folder?: string }) => void;
  onNavigateToIncomes?: () => void;
  onUpdateTransaction?: (tx: Transaction) => void;
  onPostponeTransaction?: (tx: Transaction) => Promise<boolean> | void;
  onOpenNewTransaction?: (type?: 'expense' | 'income') => void;
  onNavigateToPlanning?: () => void;
  onRenameFolder?: (oldName: string, newName: string) => void;
  onDeleteFolder?: (name: string) => void;
  dueAlerts?: DueAlertsResult;
}

const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const fullMonths = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export const Dashboard = React.memo(function Dashboard({
  transactions,
  filteredTransactions,
  currentMonthIncome = 0,
  baseMonthIncome,
  previousMonthsCarryover = 0,
  currentMonthExpense,
  currentMonthBalance,
  previousMonthsAverageExpense,
  selectedMonth,
  selectedYear,
  viewMode = 'month',
  customStartDate,
  customEndDate,
  onNavigateToTransactions,
  onNavigateToIncomes,
  onUpdateTransaction,
  onPostponeTransaction,
  onOpenNewTransaction,
  onNavigateToPlanning,
  onRenameFolder,
  onDeleteFolder,
  dueAlerts: providedDueAlerts,
}: DashboardProps) {
  const periodLabel = useMemo(() => {
    if (viewMode === '7days') return 'Últimos 7 dias';
    if (viewMode === '30days') return 'Últimos 30 dias';
    if (viewMode === 'custom' && customStartDate && customEndDate) {
      const fmt = (iso: string) => iso.split('-').reverse().join('/');
      return `${fmt(customStartDate)} a ${fmt(customEndDate)}`;
    }
    return `${fullMonths[selectedMonth] || months[selectedMonth]} ${selectedYear}`;
  }, [viewMode, customStartDate, customEndDate, selectedMonth, selectedYear]);

  const { categories: customCats } = useSettings();
  const { preferences } = usePreferences();
  const reminderDays = preferences.reminderDays ?? 3;

  const income = currentMonthIncome || 0;
  const expense = currentMonthExpense || 0;
  const netBalance = currentMonthBalance !== undefined ? currentMonthBalance : income - expense;
  const savingsRate = income > 0 ? Math.max(0, ((income - expense) / income) * 100) : 0;
  const hasIncome = income > 0;

  const diffPercentage =
    previousMonthsAverageExpense > 0
      ? ((currentMonthExpense - previousMonthsAverageExpense) / previousMonthsAverageExpense) * 100
      : 0;
  const isHigherThanAverage = currentMonthExpense > previousMonthsAverageExpense;

  const expenseTransactions = useMemo(
    () => filteredTransactions.filter((tx) => tx.type !== 'income'),
    [filteredTransactions]
  );

  const allIncomes = useMemo(
    () => transactions.filter((tx) => tx.type === 'income'),
    [transactions]
  );

  const allExpenses = useMemo(
    () => transactions.filter((tx) => tx.type !== 'income'),
    [transactions]
  );

  const pendingInvoices = useMemo(
    () => expenseTransactions.filter((tx) => !tx.isPaid),
    [expenseTransactions]
  );

  const pendingTotal = useMemo(
    () => pendingInvoices.reduce((sum, tx) => sum + (tx.amount || 0), 0),
    [pendingInvoices]
  );

  const paidInvoices = useMemo(
    () => expenseTransactions.filter((tx) => tx.isPaid === true),
    [expenseTransactions]
  );

  const paidTotal = useMemo(
    () => paidInvoices.reduce((sum, tx) => sum + (tx.amount || 0), 0),
    [paidInvoices]
  );

  const paidPercentage =
    currentMonthExpense > 0 ? Math.min(100, (paidTotal / currentMonthExpense) * 100) : 100;

  // Reaproveita dueAlerts pré-calculados no shell principal (elimina varredura duplicada de 180 dias)
  const { upcomingBills: upcomingInvoices, upcomingIncomes } = useMemo(
    () => providedDueAlerts ?? getDueAlerts(allIncomes, allExpenses, reminderDays),
    [providedDueAlerts, allIncomes, allExpenses, reminderDays]
  );

  const overdueCount = useMemo(
    () => upcomingInvoices.filter((tx) => tx.urgency === 'overdue').length,
    [upcomingInvoices]
  );
  const dueTodayCount = useMemo(
    () => upcomingInvoices.filter((tx) => tx.urgency === 'today').length,
    [upcomingInvoices]
  );
  const dueSoonCount = useMemo(
    () => upcomingInvoices.filter((tx) => tx.urgency === 'soon').length,
    [upcomingInvoices]
  );

  const [budgets, setBudgets] = useState<Record<string, number>>(() => getBudgets());

  useEffect(() => {
    const handleSync = () => setBudgets(getBudgets());
    const handleStorage = (e: StorageEvent) => {
      if (e.key && !e.key.startsWith('user_budgets') && e.key !== 'user_data') return;
      handleSync();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('settings-updated', handleSync);
    window.addEventListener('session-updated', handleSync);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('settings-updated', handleSync);
      window.removeEventListener('session-updated', handleSync);
    };
  }, []);

  const budgetMetrics = useMemo(() => {
    const categorySpendMap: Record<string, number> = {};
    filteredTransactions.forEach((tx) => {
      if (tx.type === 'income') return;
      const cat = resolveCategoryKey(tx.category, customCats);
      categorySpendMap[cat] = (categorySpendMap[cat] || 0) + (tx.amount || 0);
    });

    const activeEntries: [string, number][] = [];
    customCats.forEach((cat) => {
      const limit = getCategoryBudget(budgets, cat.id, cat.label);
      if (limit > 0) activeEntries.push([cat.id, limit]);
    });

    Object.entries(budgets).forEach(([key, val]) => {
      const numVal = Number(val);
      if (numVal > 0) {
        const canonical = resolveCategoryKey(key, customCats);
        if (!activeEntries.some(([k]) => k === canonical || k === key)) {
          activeEntries.push([key, numVal]);
        }
      }
    });

    const totalBudget = activeEntries.reduce((sum, [, val]) => sum + Number(val), 0);
    const totalBudgetSpent = activeEntries.reduce((sum, [catKey]) => {
      const catObj = customCats.find((c) => c.id === catKey);
      return sum + (categorySpendMap[catKey] || (catObj?.label ? categorySpendMap[catObj.label] : 0) || 0);
    }, 0);

    const percentage = totalBudget > 0 ? (totalBudgetSpent / totalBudget) * 100 : 0;
    const isOver = totalBudgetSpent > totalBudget && totalBudget > 0;
    const remaining = Math.max(0, totalBudget - totalBudgetSpent);

    const categoryAlerts = activeEntries
      .map(([catKey, limit]) => {
        const catObj = customCats.find((c) => c.id === catKey);
        const spent = categorySpendMap[catKey] || (catObj?.label ? categorySpendMap[catObj.label] : 0) || 0;
        const catPct = limit > 0 ? (spent / limit) * 100 : 0;
        const catLabel = catObj?.label || getCategoryLabel(catKey);
        const catColor = catObj?.color || getCategoryColor(catKey);
        return { catKey, catLabel, catColor, limit, spent, catPct, isOver: spent > limit };
      })
      .sort((a, b) => b.catPct - a.catPct);

    return {
      hasBudgets: activeEntries.length > 0,
      totalBudget,
      totalBudgetSpent,
      percentage,
      isOver,
      remaining,
      categoryAlerts,
    };
  }, [budgets, filteredTransactions, customCats]);

  const topExpenses = useMemo(() => {
    return [...expenseTransactions]
      .sort((a, b) => (b.amount || 0) - (a.amount || 0))
      .slice(0, 5);
  }, [expenseTransactions]);

  const pieData = useMemo(() => {
    const totals: Record<string, number> = {};
    filteredTransactions.forEach((tx) => {
      if (tx.type === 'income') return;
      const cat = resolveCategoryKey(tx.category, customCats);
      totals[cat] = (totals[cat] || 0) + (tx.amount || 0);
    });
    return Object.entries(totals)
      .filter(([, value]) => value > 0)
      .map(([id, value]) => {
        const found = customCats.find((c) => c.id === id);
        return {
          id,
          name: found ? found.label : getCategoryLabel(id),
          value,
          color: found ? found.color : getCategoryColor(id),
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions, customCats]);

  const barData = useMemo(() => {
    const todayIso = getLocalISODate();
    const rangeStart = new Date(selectedYear, selectedMonth - 5, 1, 0, 0, 0, 0);
    const rangeEnd = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999);

    const buckets = new Map<string, { name: string; Faturas: number; Receitas: number }>();
    const orderedKeys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const mStart = new Date(selectedYear, selectedMonth - i, 1);
      const y = mStart.getFullYear();
      const m = mStart.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      orderedKeys.push(key);
      buckets.set(key, {
        name: `${months[m]}/${y.toString().slice(-2)}`,
        Faturas: 0,
        Receitas: 0,
      });
    }

    // Única passagem de expansão para os 6 meses (em vez de 6 expansões completas)
    const allOccurrences = expandAndDeduplicateOccurrences(transactions, rangeStart, rangeEnd);
    for (const occ of allOccurrences) {
      const bucket = buckets.get(occ.date.slice(0, 7));
      if (!bucket) continue;
      if (occ.type === 'income') {
        if (isIncomeDue(occ, todayIso)) bucket.Receitas += occ.amount || 0;
      } else {
        bucket.Faturas += occ.amount || 0;
      }
    }

    return orderedKeys.map((k) => buckets.get(k)!);
  }, [transactions, selectedMonth, selectedYear]);

  const sectionVariants = {
    hidden: { opacity: 0, y: 18, filter: 'blur(7px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.07 } },
      }}
      className="flex flex-col gap-5 w-full pb-4 sm:pb-8"
    >
      {/* 1. HERO GLASS KPI STRIP (4 Frosted Translucent Cards inside the Teal Hero) */}
      <motion.div variants={sectionVariants}>
        <DashboardKPIs
          income={income}
          baseMonthIncome={baseMonthIncome ?? income}
          previousMonthsCarryover={previousMonthsCarryover}
          savingsRate={savingsRate}
          currentMonthExpense={currentMonthExpense}
          previousMonthsAverageExpense={previousMonthsAverageExpense}
          diffPercentage={diffPercentage}
          isHigherThanAverage={isHigherThanAverage}
          filteredTransactionsCount={expenseTransactions.length}
          pendingInvoicesCount={pendingInvoices.length}
          pendingTotal={pendingTotal}
          overdueCount={overdueCount}
          paidInvoicesCount={paidInvoices.length}
          paidTotal={paidTotal}
          paidPercentage={paidPercentage}
          onNavigateToIncomes={onNavigateToIncomes}
          onNavigateToAll={() => onNavigateToTransactions?.({ status: 'all' })}
          onNavigateToPending={() => onNavigateToTransactions?.({ status: 'pending' })}
          onNavigateToPaid={() => onNavigateToTransactions?.({ status: 'paid' })}
        />
      </motion.div>

      {/* 1.5 PROMINENT DUE & UPCOMING ALERTS (Faturas a vencer + Receitas a receber / vencendo hoje) */}
      {upcomingInvoices.length > 0 && (
        <motion.div variants={sectionVariants}>
          <UpcomingBillsAlert
            upcomingInvoices={upcomingInvoices}
            overdueCount={overdueCount}
            dueTodayCount={dueTodayCount}
            dueSoonCount={dueSoonCount}
            reminderDays={reminderDays}
            onNavigateToPending={() => onNavigateToTransactions?.({ status: 'pending' })}
            onUpdateTransaction={onUpdateTransaction}
            onPostponeTransaction={onPostponeTransaction}
          />
        </motion.div>
      )}

      {upcomingIncomes.length > 0 && (
        <motion.div variants={sectionVariants}>
          <UpcomingIncomesAlert
            upcomingIncomes={upcomingIncomes}
            reminderDays={reminderDays}
            onConfirmIncome={onUpdateTransaction}
            onNavigateToIncomes={onNavigateToIncomes}
          />
        </motion.div>
      )}

      {/* 2. BENTO ROW 1: Categorias (5) + Radial Gauge (4) + Dark Attention Feature Card (3) */}
      <motion.div variants={sectionVariants}>
        <VeloraTopBento
          pieData={pieData}
          currentMonthExpense={currentMonthExpense}
          currentMonthIncome={income}
          netBalance={netBalance}
          paidTotal={paidTotal}
          pendingTotal={pendingTotal}
          paidPercentage={paidPercentage}
          paidInvoicesCount={paidInvoices.length}
          totalExpensesCount={expenseTransactions.length}
          previousMonthsAverageExpense={previousMonthsAverageExpense}
          diffPercentage={diffPercentage}
          isHigherThanAverage={isHigherThanAverage}
          budgetMetrics={budgetMetrics}
          upcomingInvoices={upcomingInvoices}
          overdueCount={overdueCount}
          onNavigateToCategory={(catKey) => onNavigateToTransactions?.({ category: catKey })}
          onNavigateToPending={() => onNavigateToTransactions?.({ status: 'pending' })}
          onNavigateToAll={() => onNavigateToTransactions?.({ status: 'all' })}
        />
      </motion.div>

      {/* 3. BENTO ROW 2: Fluxo de Caixa (4) + Maiores Faturas & Composição (4) + Evolução Semestral (4) */}
      <motion.div variants={sectionVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-4 h-full">
          <CashFlowHero
            hasIncome={hasIncome || previousMonthsCarryover !== 0}
            income={income}
            baseMonthIncome={baseMonthIncome ?? income}
            previousMonthsCarryover={previousMonthsCarryover}
            expense={expense}
            paidTotal={paidTotal}
            pendingTotal={pendingTotal}
            netBalance={netBalance}
            savingsRate={savingsRate}
            monthName={periodLabel}
            year={viewMode === 'month' ? selectedYear : undefined}
            onOpenNewIncome={() => onOpenNewTransaction?.('income')}
            onNavigateToPlanning={onNavigateToPlanning}
          />
        </div>

        <div className="lg:col-span-4 h-full">
          <TopExpensesCard
            topExpenses={topExpenses}
            allExpenses={expenseTransactions}
            onNavigateToCategory={(catKey) => onNavigateToTransactions?.({ category: catKey })}
            onNavigateToAll={() => onNavigateToTransactions?.({ status: 'all' })}
            onUpdateTransaction={onUpdateTransaction}
          />
        </div>

        <div className="lg:col-span-4 h-full">
          <SemesterFlowCard
            barData={barData}
            previousMonthsAverageExpense={previousMonthsAverageExpense}
          />
        </div>
      </motion.div>

      {/* 3.5 INSTALLMENTS TIMELINE & MONTHLY BUDGET RELIEF */}
      <motion.div variants={sectionVariants} className="empty:hidden">
        <InstallmentsTimelineCard
          allExpenses={allExpenses}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          onNavigateToTransactions={onNavigateToTransactions}
        />
      </motion.div>

      {/* 4. DETAILED BUDGETS, ACCOUNTS & FOLDERS */}
      <motion.div variants={sectionVariants}>
        <BudgetMonitoringWidget
          budgetMetrics={budgetMetrics}
          monthName={periodLabel}
          onNavigateToCategory={(catKey) => onNavigateToTransactions?.({ category: catKey })}
        />
      </motion.div>

      <motion.div variants={sectionVariants}>
        <AccountsBalanceCard filteredTransactions={filteredTransactions} />
      </motion.div>

      <motion.div variants={sectionVariants}>
        <FoldersSummaryCard
          transactions={filteredTransactions}
          onFilterByFolder={(folderName) => onNavigateToTransactions?.({ folder: folderName })}
          onRenameFolder={onRenameFolder}
          onDeleteFolder={onDeleteFolder}
        />
      </motion.div>
    </motion.div>
  );
});
