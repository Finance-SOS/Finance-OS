import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Transaction } from '../types';
import { getLocalISODate } from '../lib/utils';
import { expandAndDeduplicateOccurrences, isIncomeDue } from '../lib/dateUtils';
import { 
  useSettings, 
  usePreferences,
  getCategoryLabel, 
  getCategoryColor, 
  resolveCategoryKey, 
  getCategoryBudget,
  getBudgets
} from '../lib/settings';

import { CashFlowHero } from './dashboard/CashFlowHero';
import { UpcomingBillsAlert, UpcomingInvoiceItem } from './dashboard/UpcomingBillsAlert';
import { UpcomingIncomesAlert } from './dashboard/UpcomingIncomesAlert';
import { AccountsBalanceCard } from './dashboard/AccountsBalanceCard';
import { FoldersSummaryCard } from './dashboard/FoldersSummaryCard';
import { DashboardKPIs } from './dashboard/DashboardKPIs';
import { BudgetMonitoringWidget } from './dashboard/BudgetMonitoringWidget';
import { DashboardCharts } from './dashboard/DashboardCharts';
import { TopExpensesCard } from './dashboard/TopExpensesCard';

import type { ViewMode } from './Header';

interface DashboardProps {
  transactions: Transaction[];
  filteredTransactions: Transaction[];
  currentMonthIncome?: number;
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
  onOpenNewTransaction?: (type?: 'expense' | 'income') => void;
  onNavigateToPlanning?: () => void;
  onRenameFolder?: (oldName: string, newName: string) => void;
  onDeleteFolder?: (name: string) => void;
}

const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const fullMonths = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export const Dashboard = React.memo(function Dashboard({ 
  transactions, 
  filteredTransactions, 
  currentMonthIncome = 0,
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
  onOpenNewTransaction,
  onNavigateToPlanning,
  onRenameFolder,
  onDeleteFolder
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

  // Metrics calculations
  const income = currentMonthIncome || 0;
  const expense = currentMonthExpense || 0;
  const netBalance = currentMonthBalance !== undefined ? currentMonthBalance : (income - expense);
  const savingsRate = income > 0 ? Math.max(0, ((income - expense) / income) * 100) : 0;
  const hasIncome = income > 0;

  const diffPercentage = previousMonthsAverageExpense > 0 
    ? ((currentMonthExpense - previousMonthsAverageExpense) / previousMonthsAverageExpense) * 100 
    : 0;
  const isHigherThanAverage = currentMonthExpense > previousMonthsAverageExpense;
  const diffAbsolute = Math.abs(currentMonthExpense - previousMonthsAverageExpense);

  // Expenses only (excluindo receitas da contagem de faturas)
  const expenseTransactions = useMemo(
    () => filteredTransactions.filter(tx => tx.type !== 'income'),
    [filteredTransactions]
  );

  // Due incomes that haven't been explicitly confirmed as received yet
  const dueUnconfirmedIncomes = useMemo(() => {
    const todayIso = getLocalISODate();
    return filteredTransactions.filter(
      (tx) => tx.type === 'income' && !tx.isPaid && Boolean(tx.date && tx.date <= todayIso)
    );
  }, [filteredTransactions]);

  // Pending / Unpaid invoices (trata isPaid === false ou undefined como pendente)
  const pendingInvoices = useMemo(() => {
    return expenseTransactions.filter(tx => !tx.isPaid);
  }, [expenseTransactions]);

  const pendingTotal = useMemo(() => {
    return pendingInvoices.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  }, [pendingInvoices]);

  // Paid invoices
  const paidInvoices = useMemo(() => {
    return expenseTransactions.filter(tx => tx.isPaid === true);
  }, [expenseTransactions]);

  const paidTotal = useMemo(() => {
    return paidInvoices.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  }, [paidInvoices]);

  const paidPercentage = currentMonthExpense > 0 
    ? Math.min(100, (paidTotal / currentMonthExpense) * 100) 
    : 100;

  // Upcoming & overdue invoices
  const upcomingInvoices = useMemo<UpcomingInvoiceItem[]>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return expenseTransactions
      .filter(tx => !tx.isPaid && tx.date)
      .map(tx => {
        const parts = tx.date.split('-');
        if (parts.length < 3) return null;
        const [y, m, d] = parts.map(Number);
        const dueDate = new Date(y, m - 1, d);
        dueDate.setHours(0, 0, 0, 0);
        const diffMs = dueDate.getTime() - today.getTime();
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

        let urgency: 'overdue' | 'today' | 'soon' | 'later' = 'later';
        if (diffDays < 0) urgency = 'overdue';
        else if (diffDays === 0) urgency = 'today';
        else if (diffDays <= reminderDays) urgency = 'soon';

        return {
          ...tx,
          diffDays,
          urgency
        };
      })
      .filter((item): item is UpcomingInvoiceItem => item !== null && item.urgency !== 'later')
      .sort((a, b) => a.diffDays - b.diffDays);
  }, [expenseTransactions, reminderDays]);

  const overdueCount = useMemo(() => upcomingInvoices.filter(tx => tx.urgency === 'overdue').length, [upcomingInvoices]);
  const dueTodayCount = useMemo(() => upcomingInvoices.filter(tx => tx.urgency === 'today').length, [upcomingInvoices]);
  const dueSoonCount = useMemo(() => upcomingInvoices.filter(tx => tx.urgency === 'soon').length, [upcomingInvoices]);

  // Budgets monitoring
  const [budgets, setBudgets] = useState<Record<string, number>>(() => getBudgets());

  useEffect(() => {
    const handleSync = () => {
      setBudgets(getBudgets());
    };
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
    filteredTransactions.forEach(tx => {
      if (tx.type === 'income') return;
      const cat = resolveCategoryKey(tx.category, customCats);
      categorySpendMap[cat] = (categorySpendMap[cat] || 0) + (tx.amount || 0);
    });

    const activeEntries: [string, number][] = [];
    customCats.forEach(cat => {
      const limit = getCategoryBudget(budgets, cat.id, cat.label);
      if (limit > 0) {
        activeEntries.push([cat.id, limit]);
      }
    });

    // Also include any legacy budget entries not in customCats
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
      const catObj = customCats.find(c => c.id === catKey);
      return sum + (categorySpendMap[catKey] || (catObj?.label ? categorySpendMap[catObj.label] : 0) || 0);
    }, 0);

    const percentage = totalBudget > 0 ? (totalBudgetSpent / totalBudget) * 100 : 0;
    const isOver = totalBudgetSpent > totalBudget && totalBudget > 0;
    const remaining = Math.max(0, totalBudget - totalBudgetSpent);

    const categoryAlerts = activeEntries.map(([catKey, limit]) => {
      const catObj = customCats.find(c => c.id === catKey);
      const spent = categorySpendMap[catKey] || (catObj?.label ? categorySpendMap[catObj.label] : 0) || 0;
      const catPct = limit > 0 ? (spent / limit) * 100 : 0;
      const catLabel = catObj?.label || getCategoryLabel(catKey);
      const catColor = catObj?.color || getCategoryColor(catKey);
      return {
        catKey,
        catLabel,
        catColor,
        limit,
        spent,
        catPct,
        isOver: spent > limit
      };
    }).sort((a, b) => b.catPct - a.catPct);

    return {
      hasBudgets: activeEntries.length > 0,
      totalBudget,
      totalBudgetSpent,
      percentage,
      isOver,
      remaining,
      categoryAlerts
    };
  }, [budgets, filteredTransactions, customCats]);

  // Top 5 largest expenses
  const topExpenses = useMemo(() => {
    return [...filteredTransactions]
      .filter(tx => tx.type !== 'income')
      .sort((a, b) => (b.amount || 0) - (a.amount || 0))
      .slice(0, 5);
  }, [filteredTransactions]);

  // Pie chart by Category
  const pieData = useMemo(() => {
    const totals: Record<string, number> = {};
    filteredTransactions.forEach(tx => {
      if (tx.type === 'income') return;
      const cat = resolveCategoryKey(tx.category, customCats);
      totals[cat] = (totals[cat] || 0) + (tx.amount || 0);
    });
    return Object.entries(totals)
      .filter(([, value]) => value > 0)
      .map(([id, value]) => {
        const found = customCats.find(c => c.id === id);
        return {
          id,
          name: found ? found.label : getCategoryLabel(id),
          value,
          color: found ? found.color : getCategoryColor(id)
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions, customCats]);

  // 6-Month Dual Bar Chart: Receitas x Faturas
  const barData = useMemo(() => {
    const data = [];
    const todayIso = getLocalISODate();
    for (let i = 5; i >= 0; i--) {
      const mStart = new Date(selectedYear, selectedMonth - i, 1, 0, 0, 0, 0);
      const mEnd = new Date(selectedYear, selectedMonth - i + 1, 0, 23, 59, 59, 999);
      const y = mStart.getFullYear();
      const m = mStart.getMonth();

      const monthOccurrences = expandAndDeduplicateOccurrences(transactions, mStart, mEnd);
      let totalExpense = 0;
      let totalIncome = 0;

      for (const occ of monthOccurrences) {
        if (occ.type === 'income') {
          if (isIncomeDue(occ, todayIso)) {
            totalIncome += occ.amount || 0;
          }
        } else {
          totalExpense += occ.amount || 0;
        }
      }

      data.push({ 
        name: `${months[m]}/${y.toString().slice(-2)}`, 
        Faturas: totalExpense,
        Receitas: totalIncome
      });
    }
    return data;
  }, [transactions, selectedMonth, selectedYear]);

  const sectionVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 320, damping: 28 } },
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
      }}
      className="flex flex-col gap-4 sm:gap-6 w-full pb-4 sm:pb-8"
    >

      {/* Cash Flow Hero Banner */}
      <motion.div variants={sectionVariants}>
        <CashFlowHero
          hasIncome={hasIncome}
          income={income}
          expense={expense}
          netBalance={netBalance}
          savingsRate={savingsRate}
          monthName={periodLabel}
          year={viewMode === 'month' ? selectedYear : undefined}
          onOpenNewIncome={() => onOpenNewTransaction?.('income')}
          onNavigateToPlanning={onNavigateToPlanning}
        />
      </motion.div>

      {/* Upcoming & Overdue Invoices Alert Banner */}
      <motion.div variants={sectionVariants}>
        <UpcomingBillsAlert
          upcomingInvoices={upcomingInvoices}
          overdueCount={overdueCount}
          dueTodayCount={dueTodayCount}
          dueSoonCount={dueSoonCount}
          reminderDays={reminderDays}
          onNavigateToPending={() => onNavigateToTransactions?.({ status: 'pending' })}
          onUpdateTransaction={onUpdateTransaction}
        />
      </motion.div>

      {/* Due Unconfirmed Incomes Alert */}
      {dueUnconfirmedIncomes.length > 0 && (
        <motion.div variants={sectionVariants}>
          <UpcomingIncomesAlert
            dueUnconfirmedIncomes={dueUnconfirmedIncomes}
            onConfirmIncome={onUpdateTransaction}
            onNavigateToIncomes={onNavigateToIncomes}
          />
        </motion.div>
      )}
      
      {/* Executive KPI Stats (4 Cards) */}
      <motion.div variants={sectionVariants}>
        <DashboardKPIs
          currentMonthExpense={currentMonthExpense}
          previousMonthsAverageExpense={previousMonthsAverageExpense}
          diffPercentage={diffPercentage}
          isHigherThanAverage={isHigherThanAverage}
          diffAbsolute={diffAbsolute}
          filteredTransactionsCount={expenseTransactions.length}
          pendingInvoicesCount={pendingInvoices.length}
          pendingTotal={pendingTotal}
          paidInvoicesCount={paidInvoices.length}
          paidTotal={paidTotal}
          paidPercentage={paidPercentage}
          onNavigateToAll={() => onNavigateToTransactions?.({ status: 'all' })}
          onNavigateToPending={() => onNavigateToTransactions?.({ status: 'pending' })}
          onNavigateToPaid={() => onNavigateToTransactions?.({ status: 'paid' })}
        />
      </motion.div>

      {/* Monthly Budget Monitoring Widget */}
      <motion.div variants={sectionVariants}>
        <BudgetMonitoringWidget
          budgetMetrics={budgetMetrics}
          monthName={periodLabel}
          year={viewMode === 'month' ? undefined : undefined}
          onNavigateToCategory={(catKey) => onNavigateToTransactions?.({ category: catKey })}
        />
      </motion.div>

      {/* Charts Section (Donut & Dual Bar Chart) */}
      <motion.div variants={sectionVariants}>
        <DashboardCharts
          pieData={pieData}
          barData={barData}
          currentMonthExpense={currentMonthExpense}
          previousMonthsAverageExpense={previousMonthsAverageExpense}
          onNavigateToCategory={(catKey) => onNavigateToTransactions?.({ category: catKey })}
        />
      </motion.div>

      {/* Top Expenses Highlight Panel */}
      <motion.div variants={sectionVariants}>
        <TopExpensesCard
          topExpenses={topExpenses}
          onNavigateToCategory={(catKey) => onNavigateToTransactions?.({ category: catKey })}
          onNavigateToAll={() => onNavigateToTransactions?.({ status: 'all' })}
          onUpdateTransaction={onUpdateTransaction}
        />
      </motion.div>

      {/* Balance & Movement by Account */}
      <motion.div variants={sectionVariants}>
        <AccountsBalanceCard filteredTransactions={filteredTransactions} />
      </motion.div>

      {/* Summary & Management by Folder */}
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
