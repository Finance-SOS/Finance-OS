import { useCallback, type MutableRefObject } from 'react';
import { Transaction } from '../types';
import { getInstallmentPayoffSummary } from '../lib/dateUtils';
import { formatCurrency } from '../lib/utils';
import {
  buildSinglePayoffSettlement,
  buildVirtualPayoffInstallments,
} from '../lib/transactionOccurrences';
import { isAuthErrorStatus, type TransactionsApiClient } from '../lib/transactionsApi';

export interface PayoffInstallmentOptions {
  mode: 'single' | 'all_installments';
  payoffDate: string;
  payoffAmount: number;
}

interface UseTransactionPayoffOptions {
  api: TransactionsApiClient;
  expensesRef: MutableRefObject<Transaction[]>;
  showToastRef: MutableRefObject<(message: string, type: 'success' | 'error') => void>;
  withMutationLock: <T>(fn: () => Promise<T>) => Promise<T>;
  refreshTransactionsAndIncomes: (targets?: {
    expenses?: boolean;
    incomes?: boolean;
    silent?: boolean;
  }) => Promise<boolean>;
}

export function useTransactionPayoff({
  api,
  expensesRef,
  showToastRef,
  withMutationLock,
  refreshTransactionsAndIncomes,
}: UseTransactionPayoffOptions) {
  const handlePayoffInstallmentDebt = useCallback(
    async (targetTx: Transaction, options: PayoffInstallmentOptions): Promise<boolean> => {
      return withMutationLock(async () => {
        const summary = getInstallmentPayoffSummary(targetTx, expensesRef.current);
        if (!summary || summary.unpaidCount === 0) {
          showToastRef.current('Esta compra parcelada já está totalmente quitada.', 'error');
          return false;
        }

        try {
          if (options.mode === 'all_installments') {
            const concreteUnpaidIds = summary.unpaidOccurrences
              .filter((o) => !o.originalDate)
              .map((o) => o.id);
            const virtualUnpaid = summary.unpaidOccurrences.filter((o) => Boolean(o.originalDate));

            if (concreteUnpaidIds.length > 0) {
              const { response } = await api.bulkUpdateTransactions(
                concreteUnpaidIds,
                { isPaid: true },
                false
              );
              if (!response.ok) {
                if (!isAuthErrorStatus(response.status)) {
                  showToastRef.current('Falha ao quitar parcelas pendentes no servidor.', 'error');
                }
                return false;
              }
            }

            if (virtualUnpaid.length > 0) {
              const items = buildVirtualPayoffInstallments(virtualUnpaid, summary.seriesId);
              const { response } = await api.bulkCreateExpenses(items);
              if (!response.ok) {
                if (!isAuthErrorStatus(response.status)) {
                  showToastRef.current('Falha ao registrar parcelas quitadas no servidor.', 'error');
                }
                return false;
              }
            }

            await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: false });
            showToastRef.current(
              `Dívida quitada! ${summary.unpaidCount} ${summary.unpaidCount === 1 ? 'parcela marcada' : 'parcelas marcadas'} como paga.`,
              'success'
            );
            return true;
          }

          // Modo 'single': quitação consolidada em pagamento único na data escolhida (encerra parcelas futuras)
          const payoffAmount = Number(Number(options.payoffAmount).toFixed(2));
          if (!Number.isFinite(payoffAmount) || payoffAmount <= 0 || !options.payoffDate) {
            showToastRef.current('Informe uma data e um valor válidos para a quitação.', 'error');
            return false;
          }

          const { baseTx, seriesRecords, paidCount, unpaidCount } = summary;
          const { settlementPayload, discount } = buildSinglePayoffSettlement(
            summary,
            options.payoffDate,
            payoffAmount
          );

          if (paidCount === 0) {
            if (seriesRecords.length === 1) {
              const { response } = await api.updateTransaction(baseTx.id, settlementPayload, false);
              if (!response.ok) {
                if (!isAuthErrorStatus(response.status)) {
                  showToastRef.current('Não foi possível quitar a dívida no servidor.', 'error');
                }
                return false;
              }
            } else {
              const delRes = await api.deleteTransaction(baseTx.id, false);
              if (!delRes.response.ok) {
                if (!isAuthErrorStatus(delRes.response.status)) {
                  showToastRef.current('Não foi possível encerrar as parcelas anteriores no servidor.', 'error');
                }
                return false;
              }
              const postRes = await api.createTransaction(settlementPayload, false);
              if (!postRes.response.ok) {
                await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: true });
                if (!isAuthErrorStatus(postRes.response.status)) {
                  showToastRef.current('Falha ao registrar o lançamento de quitação.', 'error');
                }
                return false;
              }
            }
          } else {
            // Preserva histórico das parcelas já pagas desvinculando-as como 'quitado' (não re-expandem nem sofrem cascade delete)
            const paidSiblings = seriesRecords.filter((r) => r.id !== baseTx.id && r.isPaid === true);
            const unpaidSiblings = seriesRecords.filter((r) => r.id !== baseTx.id && !r.isPaid);

            for (const sib of paidSiblings) {
              const res = await api.updateTransaction(sib.id, { recurrence: 'quitado' }, false);
              if (!res.response.ok) {
                if (!isAuthErrorStatus(res.response.status)) {
                  showToastRef.current('Falha ao preservar histórico das parcelas pagas.', 'error');
                }
                return false;
              }
            }

            if (baseTx.isPaid) {
              // Desvincula e remove eventuais parcelas concretas não pagas sem acionar cascade no baseTx
              for (const uSib of unpaidSiblings) {
                const unlinkRes = await api.updateTransaction(uSib.id, { recurrence: '' }, false);
                if (!unlinkRes.response.ok) {
                  await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: true });
                  if (!isAuthErrorStatus(unlinkRes.response.status)) {
                    showToastRef.current('Falha ao desvincular parcelas pendentes antes da exclusão.', 'error');
                  }
                  return false;
                }
                const delSibRes = await api.deleteTransaction(uSib.id, false);
                if (!delSibRes.response.ok) {
                  await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: true });
                  if (!isAuthErrorStatus(delSibRes.response.status)) {
                    showToastRef.current('Falha ao remover parcela pendente no servidor.', 'error');
                  }
                  return false;
                }
              }

              const baseRes = await api.updateTransaction(baseTx.id, { recurrence: 'quitado' }, false);
              if (!baseRes.response.ok) {
                await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: true });
                if (!isAuthErrorStatus(baseRes.response.status)) {
                  showToastRef.current('Falha ao encerrar projeções futuras da compra parcelada.', 'error');
                }
                return false;
              }
            } else {
              // baseTx não está paga: remove baseTx e quaisquer irmãs não pagas (as pagas já estão desvinculadas com 'quitado')
              const delRes = await api.deleteTransaction(baseTx.id, false);
              if (!delRes.response.ok) {
                await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: true });
                if (!isAuthErrorStatus(delRes.response.status)) {
                  showToastRef.current('Falha ao encerrar parcelas pendentes no servidor.', 'error');
                }
                return false;
              }
            }

            const postRes = await api.createTransaction(settlementPayload, false);
            if (!postRes.response.ok) {
              await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: true });
              if (!isAuthErrorStatus(postRes.response.status)) {
                showToastRef.current('Falha ao registrar o pagamento de quitação.', 'error');
              }
              return false;
            }
          }

          await refreshTransactionsAndIncomes({ expenses: true, incomes: false, silent: false });
          if (discount > 0) {
            showToastRef.current(
              `Dívida quitada! Economia de ${formatCurrency(discount)} nas ${unpaidCount} parcelas restantes.`,
              'success'
            );
          } else {
            showToastRef.current(
              `Dívida quitada! ${unpaidCount} ${unpaidCount === 1 ? 'parcela encerrada' : 'parcelas encerradas'} com sucesso.`,
              'success'
            );
          }
          return true;
        } catch (error) {
          console.error('Failed to payoff installment debt:', error);
          showToastRef.current('Falha de rede ao quitar dívida parcelada.', 'error');
          return false;
        }
      });
    },
    [api, expensesRef, refreshTransactionsAndIncomes, showToastRef, withMutationLock]
  );

  return { handlePayoffInstallmentDebt };
}
