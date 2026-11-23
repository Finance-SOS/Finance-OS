import { describe, it, expect } from 'vitest';
import { buildMonthlyForecast } from '../futurePurchases';
import type { FuturePurchase, Transaction } from '../../types';

describe('buildMonthlyForecast', () => {
  it('calcula saldo livre antes e depois de compras futuras parceladas', () => {
    const transactions: Transaction[] = [
      {
        id: 'inc-1',
        date: '2026-10-05',
        description: 'Salário',
        amount: 5000,
        category: 'outros',
        type: 'income',
        isFixed: true,
        isPaid: true,
      },
      {
        id: 'exp-1',
        date: '2026-10-10',
        description: 'Aluguel',
        amount: 2000,
        category: 'moradia',
        type: 'expense',
        isFixed: true,
        isPaid: true,
      },
    ];

    const futurePurchases: FuturePurchase[] = [
      {
        id: 'fp-1',
        title: 'Monitor 4K',
        amount: 1200,
        installments: 3,
        targetDate: '2026-11-15',
        category: 'tecnologia',
        priority: 'high',
        status: 'planned',
        includeInSimulation: true,
      },
    ];

    const forecast = buildMonthlyForecast({
      transactions,
      futurePurchases,
      startMonth: 10, // Novembro (0-indexed)
      startYear: 2026,
      horizonMonths: 4,
    });

    expect(forecast).toHaveLength(4);
    // Nov, Dez, Jan têm parcela de R$ 400
    expect(forecast[0].simulatedPurchasesAmount).toBe(400);
    expect(forecast[0].freeBalanceBeforeSimulation).toBe(3000);
    expect(forecast[0].freeBalanceAfterSimulation).toBe(2600);
    expect(forecast[1].simulatedPurchasesAmount).toBe(400);
    expect(forecast[2].simulatedPurchasesAmount).toBe(400);
    // Fev (4º mês) não tem mais parcela
    expect(forecast[3].simulatedPurchasesAmount).toBe(0);
    expect(forecast[3].freeBalanceAfterSimulation).toBe(3000);
  });
});
