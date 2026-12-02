import { describe, it, expect } from 'vitest';
import {
  buildTransactionPayload,
  calculateInstallmentBreakdown,
  collectRecentDescriptionSuggestions,
  parseAmountInput,
} from '../../components/transaction-modal/transactionFormHelpers';
import type { Transaction } from '../../types';

describe('transactionFormHelpers', () => {
  it('interpreta valores monetários em formato brasileiro e internacional', () => {
    expect(parseAmountInput('150,50')).toBe(150.5);
    expect(parseAmountInput('1.250,90')).toBe(1250.9);
    expect(parseAmountInput('1250.90')).toBe(1250.9);
    expect(parseAmountInput('1,250.90')).toBe(1250.9);
    expect(parseAmountInput('R$ 89,90')).toBe(89.9);
    expect(Number.isNaN(parseAmountInput(''))).toBe(true);
  });

  it('calcula parcelamento tanto por valor total quanto por valor da parcela', () => {
    expect(calculateInstallmentBreakdown(1200, true, false, 12, 'total')).toEqual({
      installmentValue: 100,
      totalPurchaseValue: 1200,
    });

    expect(calculateInstallmentBreakdown(150, true, false, 10, 'installment')).toEqual({
      installmentValue: 150,
      totalPurchaseValue: 1500,
    });
  });

  it('monta payload corretamente no modo "por parcela"', () => {
    const built = buildTransactionPayload({
      description: 'Notebook Dell',
      totalAmount: '350,00',
      txType: 'expense',
      category: 'tecnologia',
      date: '2026-12-10',
      isPaid: false,
      isInstallment: true,
      installmentAmountMode: 'installment',
      isFixed: false,
      recurrence: 'mensal',
      totalInstallments: '10',
      currentInstallment: '1',
      account: 'cartao_credito',
      attachment: '',
      group: '',
      isCreatingNewFolder: false,
      newFolderName: '',
    });

    expect(built).not.toBeNull();
    expect(built?.tx.amount).toBe(350);
    expect(built?.tx.totalAmount).toBe(3500);
    expect(built?.tx.totalInstallments).toBe(10);
    expect(built?.tx.isPaid).toBe(false);
  });

  it('agrupa e ordena sugestões recentes por frequência e filtra por tipo', () => {
    const history: Transaction[] = [
      {
        id: '1',
        description: 'Supermercado Assaí',
        amount: 420,
        type: 'expense',
        category: 'alimentacao',
        date: '2026-11-10',
        isFixed: false,
        isPaid: true,
      },
      {
        id: '2',
        description: 'Supermercado Assaí',
        amount: 380,
        type: 'expense',
        category: 'alimentacao',
        date: '2026-11-20',
        isFixed: false,
        isPaid: true,
      },
      {
        id: '3',
        description: 'Aluguel',
        amount: 2000,
        type: 'expense',
        category: 'moradia',
        date: '2026-11-05',
        isFixed: true,
        isPaid: true,
      },
      {
        id: '4',
        description: 'Salário',
        amount: 6000,
        type: 'income',
        category: 'outros',
        date: '2026-11-05',
        isFixed: true,
        isPaid: true,
      },
    ];

    const expenseSuggestions = collectRecentDescriptionSuggestions(history, 'expense', '');
    expect(expenseSuggestions.map((s) => s.description)).toEqual([
      'Supermercado Assaí',
      'Aluguel',
    ]);

    const filtered = collectRecentDescriptionSuggestions(history, 'expense', 'assai');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].category).toBe('alimentacao');
  });
});
