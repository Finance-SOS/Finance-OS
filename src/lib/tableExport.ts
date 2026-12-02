import { Transaction } from '../types';
import { downloadCsv } from './safeLinks';
import { formatFullDate } from './categoryIcons';
import { getCategoryLabel, getAccountLabel } from './settings';
import { isIncomeDue } from './dateUtils';

export function exportExpensesToCsv(transactions: Transaction[]): void {
  if (transactions.length === 0) return;

  const headers = [
    'Data',
    'Descrição',
    'Categoria',
    'Parcela',
    'Valor Parcela',
    'Valor Total',
    'Status',
  ];

  const rows = transactions.map((tx) => [
    formatFullDate(tx.date),
    tx.description,
    getCategoryLabel(tx.category),
    tx.totalInstallments && tx.totalInstallments > 1
      ? `${tx.currentInstallment}/${tx.totalInstallments}`
      : 'À vista',
    tx.amount.toFixed(2).replace('.', ','),
    (tx.totalAmount || tx.amount).toFixed(2).replace('.', ','),
    tx.isPaid ? 'Pago' : 'Pendente',
  ]);

  downloadCsv(`faturas_${new Date().getTime()}.csv`, headers, rows);
}

export function exportIncomesToCsv(incomes: Transaction[]): void {
  if (incomes.length === 0) return;

  const headers = ['Data', 'Descrição', 'Categoria', 'Conta', 'Pasta', 'Valor', 'Status'];

  const rows = incomes.map((tx) => {
    const due = isIncomeDue(tx);
    const statusText = !due ? 'A Vencer' : tx.isPaid ? 'Recebido' : 'Vencida / A Receber';
    return [
      formatFullDate(tx.date),
      tx.description,
      getCategoryLabel(tx.category),
      tx.account ? getAccountLabel(tx.account) : '-',
      tx.group || '-',
      tx.amount.toFixed(2).replace('.', ','),
      statusText,
    ];
  });

  downloadCsv(`receitas_${new Date().getTime()}.csv`, headers, rows);
}
