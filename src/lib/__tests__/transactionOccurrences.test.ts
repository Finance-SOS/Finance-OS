import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  isSeriesId,
  getPeriodRange,
  normalizeServerTransaction,
  sortTransactionsByDateDesc,
  deduplicateRawIds,
  resolveTransactionUpdatePlan,
  buildDuplicateTransaction,
  buildVirtualPayoffInstallments,
  buildSinglePayoffSettlement,
  calculateCurrentMonthIncome,
  calculateCurrentMonthExpense,
  calculatePreviousMonthsAverageExpense,
  removeSeriesItemsById,
  removeSeriesItemsByIds,
  partitionBulkUpdateTargets,
} from '../transactionOccurrences';
import type { Transaction } from '../../types';
import type { InstallmentPayoffSummary } from '../dateUtils';

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    description: 'Despesa teste',
    amount: 100,
    type: 'expense',
    category: 'alimentacao',
    date: '2026-06-15',
    isFixed: false,
    isPaid: false,
    ...overrides,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('transactionOccurrences', () => {
  describe('isSeriesId', () => {
    it('reconhece ObjectIds hexadecimais de 24 caracteres e prefixo series:', () => {
      expect(isSeriesId('507f1f77bcf86cd799439011')).toBe(true);
      expect(isSeriesId('  ABCDEF1234567890abcdef12  ')).toBe(true);
      expect(isSeriesId('series:tx-abc-123')).toBe(true);
      expect(isSeriesId('  series:999  ')).toBe(true);
    });

    it('rejeita valores vazios, frequências fixas e strings inválidas', () => {
      expect(isSeriesId(undefined)).toBe(false);
      expect(isSeriesId('')).toBe(false);
      expect(isSeriesId('   ')).toBe(false);
      expect(isSeriesId('mensal')).toBe(false);
      expect(isSeriesId('semanal')).toBe(false);
      expect(isSeriesId('anual')).toBe(false);
      expect(isSeriesId('507f1f77bcf86cd79943901')).toBe(false); // 23 chars
      expect(isSeriesId('507f1f77bcf86cd79943901z')).toBe(false); // non-hex
      expect(isSeriesId('tx-12345')).toBe(false);
    });
  });

  describe('getPeriodRange', () => {
    it('calcula início e fim exatos no modo month (incluindo fevereiro bissexto e normal)', () => {
      const febNormal = getPeriodRange(1, 2026, 'month', '', '');
      expect(febNormal.start.getFullYear()).toBe(2026);
      expect(febNormal.start.getMonth()).toBe(1);
      expect(febNormal.start.getDate()).toBe(1);
      expect(febNormal.start.getHours()).toBe(0);
      expect(febNormal.end.getFullYear()).toBe(2026);
      expect(febNormal.end.getMonth()).toBe(1);
      expect(febNormal.end.getDate()).toBe(28);
      expect(febNormal.end.getHours()).toBe(23);
      expect(febNormal.end.getMinutes()).toBe(59);

      const febLeap = getPeriodRange(1, 2024, 'month', '', '');
      expect(febLeap.end.getDate()).toBe(29);
    });

    it('calcula janelas móveis de 7days e 30days a partir da data atual', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 5, 20, 14, 30, 0)); // 20/06/2026

      const range7 = getPeriodRange(5, 2026, '7days', '', '');
      expect(range7.start.getFullYear()).toBe(2026);
      expect(range7.start.getMonth()).toBe(5);
      expect(range7.start.getDate()).toBe(13);
      expect(range7.start.getHours()).toBe(0);
      expect(range7.end.getDate()).toBe(20);
      expect(range7.end.getHours()).toBe(23);

      const range30 = getPeriodRange(5, 2026, '30days', '', '');
      expect(range30.start.getFullYear()).toBe(2026);
      expect(range30.start.getMonth()).toBe(4); // Maio
      expect(range30.start.getDate()).toBe(21);
      expect(range30.end.getMonth()).toBe(5);
      expect(range30.end.getDate()).toBe(20);
    });

    it('calcula intervalo customizado, inverte datas trocadas e usa fallback quando inválido', () => {
      const normal = getPeriodRange(5, 2026, 'custom', '2026-06-05', '2026-06-25');
      expect(normal.start.getDate()).toBe(5);
      expect(normal.end.getDate()).toBe(25);

      const inverted = getPeriodRange(5, 2026, 'custom', '2026-06-25', '2026-06-05');
      expect(inverted.start.getDate()).toBe(5);
      expect(inverted.end.getDate()).toBe(25);

      const fallback = getPeriodRange(3, 2026, 'custom', 'invalid-date', '');
      expect(fallback.start.getMonth()).toBe(3);
      expect(fallback.start.getDate()).toBe(1);
      expect(fallback.end.getMonth()).toBe(3);
      expect(fallback.end.getDate()).toBe(30);
    });
  });

  describe('normalizeServerTransaction', () => {
    it('normaliza id a partir de id, _id ou fallbackId e força o tipo informado', () => {
      const fromId = normalizeServerTransaction(
        { id: 'abc', _id: 'mongo-1', description: 'Aluguel', amount: 1500, date: '2026-06-10' },
        'expense'
      );
      expect(fromId.id).toBe('abc');
      expect(fromId.type).toBe('expense');

      const fromMongo = normalizeServerTransaction(
        { _id: '507f1f77bcf86cd799439011', description: 'Salário', amount: 5000, date: '2026-06-05' },
        'income'
      );
      expect(fromMongo.id).toBe('507f1f77bcf86cd799439011');
      expect(fromMongo.type).toBe('income');

      const fromFallback = normalizeServerTransaction(
        { description: 'Freela', amount: 800, date: '2026-06-12' },
        'income',
        'fallback-id'
      );
      expect(fromFallback.id).toBe('fallback-id');

      const emptyId = normalizeServerTransaction({ description: 'Sem ID' }, 'expense');
      expect(emptyId.id).toBe('');
    });
  });

  describe('sortTransactionsByDateDesc', () => {
    it('ordena da data mais recente para a mais antiga sem mutar o array original', () => {
      const txs = [
        makeTx({ id: '1', date: '2026-05-01' }),
        makeTx({ id: '2', date: '2026-07-10' }),
        makeTx({ id: '3', date: '2026-06-15' }),
      ];

      const sorted = sortTransactionsByDateDesc(txs);
      expect(sorted.map((t) => t.id)).toEqual(['2', '3', '1']);
      expect(txs.map((t) => t.id)).toEqual(['1', '2', '3']);
    });
  });

  describe('deduplicateRawIds', () => {
    it('extrai IDs base de chaves compostas (id__date) e remove duplicatas mantendo a ordem', () => {
      expect(
        deduplicateRawIds([
          'tx-1__2026-06-10',
          'tx-1__2026-07-10',
          'tx-2',
          'tx-2__2026-08-10',
          'tx-3',
        ])
      ).toEqual(['tx-1', 'tx-2', 'tx-3']);
    });
  });

  describe('resolveTransactionUpdatePlan', () => {
    it('retorna update_existing para transação concreta sem originalDate diferente', () => {
      const tx = makeTx({ id: 'tx-base', date: '2026-06-15', isPaid: true });
      const plan = resolveTransactionUpdatePlan(tx, [tx], false);

      expect(plan.kind).toBe('update_existing');
      expect(plan.payload.id).toBe('tx-base');
      expect(plan.payload.type).toBe('expense');
      expect(plan.payload.isPaid).toBe(true);
    });

    it('retorna create_concrete ao editar ocorrência virtual mantendo o mesmo dia de vencimento', () => {
      const baseTx = makeTx({
        id: '507f1f77bcf86cd799439011',
        date: '2026-05-15',
        isFixed: true,
        recurrence: 'mensal',
        isPaid: true,
      });
      const virtualEdited = makeTx({
        id: baseTx.id,
        date: '2026-06-15',
        originalDate: '2026-05-15',
        originalCurrentInstallment: 1,
        recurrence: 'mensal',
        isPaid: true,
      });

      const plan = resolveTransactionUpdatePlan(virtualEdited, [baseTx], false);
      expect(plan.kind).toBe('create_concrete');
      expect(plan.payload.id).not.toBe(baseTx.id);
      expect(plan.payload.recurrence).toBe(baseTx.id);
      expect(plan.payload.originalDate).toBeUndefined();
      expect(plan.payload.originalCurrentInstallment).toBeUndefined();
      expect(plan.payload.date).toBe('2026-06-15');
    });

    it('preserva seriesId existente ao materializar ocorrência virtual de série', () => {
      const virtualSeriesOcc = makeTx({
        id: 'tx-child-1',
        date: '2026-02-28',
        originalDate: '2026-01-31', // Dia 31 ajustado para 28 em fev não conta como mudança de dia
        recurrence: 'series:parent-99',
        isPaid: true,
      });

      const plan = resolveTransactionUpdatePlan(virtualSeriesOcc, [], true);
      expect(plan.kind).toBe('create_concrete');
      expect(plan.payload.type).toBe('income');
      expect(plan.payload.recurrence).toBe('series:parent-99');
    });

    it('atualiza o dia na transação base preservando isPaid e parcela originais quando o dia muda', () => {
      const baseTx = makeTx({
        id: 'tx-parent',
        date: '2026-05-10',
        currentInstallment: 1,
        totalInstallments: 6,
        isPaid: true,
      });
      const virtualDayChanged = makeTx({
        id: 'tx-parent',
        date: '2026-06-22', // Mudou do dia 10 para 22
        originalDate: '2026-05-10',
        originalCurrentInstallment: 1,
        currentInstallment: 2,
        totalInstallments: 6,
        isPaid: false,
      });

      const plan = resolveTransactionUpdatePlan(virtualDayChanged, [baseTx], false);
      expect(plan.kind).toBe('update_existing');
      expect(plan.payload.id).toBe('tx-parent');
      expect(plan.payload.date).toBe('2026-05-22');
      expect(plan.payload.currentInstallment).toBe(1);
      expect(plan.payload.isPaid).toBe(true);
      expect(plan.payload.originalDate).toBeUndefined();
      expect(plan.payload.originalCurrentInstallment).toBeUndefined();
    });
  });

  describe('buildDuplicateTransaction', () => {
    it('cria cópia com novo ID, sufixo "(Cópia)" e sem metadados virtuais', () => {
      const source = makeTx({
        id: 'tx-orig',
        description: 'Internet Fibra',
        amount: 129.9,
        originalDate: '2026-05-10',
        originalCurrentInstallment: 1,
      });

      const copy = buildDuplicateTransaction(source);
      expect(copy.id).not.toBe(source.id);
      expect(copy.id).toMatch(/^tx_/);
      expect(copy.description).toBe('Internet Fibra (Cópia)');
      expect(copy.amount).toBe(129.9);
      expect(copy.originalDate).toBeUndefined();
      expect(copy.originalCurrentInstallment).toBeUndefined();
    });
  });

  describe('buildVirtualPayoffInstallments', () => {
    it('converte parcelas virtuais em payloads concretos pagos vinculados à série', () => {
      const virtuals: Transaction[] = [
        makeTx({
          id: 'base-1',
          date: '2026-07-10',
          originalDate: '2026-05-10',
          originalCurrentInstallment: 1,
          currentInstallment: 3,
          totalInstallments: 4,
          isFixed: true,
          isPaid: false,
        }),
        makeTx({
          id: 'base-1',
          date: '2026-08-10',
          originalDate: '2026-05-10',
          originalCurrentInstallment: 1,
          currentInstallment: 4,
          totalInstallments: 4,
          isFixed: false,
          isPaid: false,
        }),
      ];

      const payloads = buildVirtualPayoffInstallments(virtuals, 'series:base-1');
      expect(payloads).toHaveLength(2);
      payloads.forEach((p, idx) => {
        expect('id' in p).toBe(false);
        expect(p.type).toBe('expense');
        expect(p.isFixed).toBe(false);
        expect(p.isPaid).toBe(true);
        expect(p.recurrence).toBe('series:base-1');
        expect(p.originalDate).toBeUndefined();
        expect(p.originalCurrentInstallment).toBeUndefined();
        expect(p.currentInstallment).toBe(idx + 3);
      });
    });
  });

  describe('buildSinglePayoffSettlement', () => {
    const makeSummary = (overrides: Partial<InstallmentPayoffSummary> = {}): InstallmentPayoffSummary => {
      const baseTx = makeTx({
        id: 'base-1',
        description: 'Notebook Pro',
        amount: 500,
        totalAmount: 3000,
        currentInstallment: 1,
        totalInstallments: 6,
        category: 'tecnologia',
        account: 'Nubank',
        group: 'Pessoal',
      });
      return {
        seriesId: 'base-1',
        baseTx,
        seriesRecords: [baseTx],
        allOccurrences: [],
        paidOccurrences: [],
        unpaidOccurrences: [],
        totalInstallments: 6,
        paidCount: 2,
        unpaidCount: 4,
        paidAmount: 1000,
        remainingAmount: 2000,
        ...overrides,
      };
    };

    it('gera lançamento único de quitação com desconto calculado e contagem de parcelas', () => {
      const summary = makeSummary();
      const { settlementPayload, discount } = buildSinglePayoffSettlement(summary, '2026-06-20', 1850.55);

      expect(discount).toBe(149.45);
      expect(settlementPayload).toMatchObject({
        description: 'Notebook Pro (Quitação 4x)',
        amount: 1850.55,
        totalAmount: 1850.55,
        currentInstallment: 1,
        totalInstallments: 1,
        type: 'expense',
        category: 'tecnologia',
        date: '2026-06-20',
        isFixed: false,
        isPaid: true,
        recurrence: '',
        account: 'Nubank',
        group: 'Pessoal',
      });
    });

    it('trata parcela única restante, remove sufixo anterior de quitação e zera desconto negativo', () => {
      const summary = makeSummary({
        baseTx: makeTx({ description: 'Celular (Quitação 3x)', category: 'tecnologia' }),
        unpaidCount: 1,
        remainingAmount: 400,
      });

      const { settlementPayload, discount } = buildSinglePayoffSettlement(summary, '2026-06-21', 420);
      expect(settlementPayload.description).toBe('Celular (Quitação)');
      expect(discount).toBe(0);
    });

    it('usa descrição padrão quando baseDesc fica vazia e respeita limite de 200 caracteres', () => {
      const emptyDescSummary = makeSummary({
        baseTx: makeTx({ description: '   (Quitação)  ' }),
        unpaidCount: 1,
        remainingAmount: 100,
      });
      expect(buildSinglePayoffSettlement(emptyDescSummary, '2026-06-21', 100).settlementPayload.description).toBe(
        'Compra parcelada (Quitação)'
      );

      const longDescSummary = makeSummary({
        baseTx: makeTx({ description: 'A'.repeat(250) }),
        unpaidCount: 5,
        remainingAmount: 500,
      });
      expect(buildSinglePayoffSettlement(longDescSummary, '2026-06-21', 500).settlementPayload.description.length).toBe(
        200
      );
    });
  });

  describe('calculateCurrentMonthIncome & calculateCurrentMonthExpense', () => {
    it('soma apenas receitas vencidas ou marcadas como recebidas', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 5, 15, 10, 0, 0)); // 2026-06-15

      const incomes: Transaction[] = [
        makeTx({ id: 'i1', type: 'income', amount: 3000.1, date: '2026-06-05', isPaid: false }), // vencida -> conta
        makeTx({ id: 'i2', type: 'income', amount: 500.25, date: '2026-06-25', isPaid: true }), // futura mas já recebida -> conta
        makeTx({ id: 'i3', type: 'income', amount: 1200, date: '2026-06-28', isPaid: false }), // futura não recebida -> ignora
        makeTx({ id: 'e1', type: 'expense', amount: 999, date: '2026-06-01', isPaid: true }), // despesa -> ignora
      ];

      expect(calculateCurrentMonthIncome(incomes)).toBe(3500.35);
    });

    it('soma todas as despesas filtradas com arredondamento para 2 casas decimais', () => {
      const expenses: Transaction[] = [
        makeTx({ id: 'e1', amount: 10.1, isPaid: true }),
        makeTx({ id: 'e2', amount: 20.2, isPaid: false }),
        makeTx({ id: 'e3', amount: 0 }),
      ];

      expect(calculateCurrentMonthExpense(expenses)).toBe(30.3);
      expect(calculateCurrentMonthExpense([])).toBe(0);
    });
  });

  describe('calculatePreviousMonthsAverageExpense', () => {
    it('calcula a média dos últimos N meses incluindo projeções fixas e virada de ano', () => {
      const expenses: Transaction[] = [
        // Fixa mensal a partir de Out/2025: conta em Out, Nov e Dez (300/mês)
        makeTx({
          id: 'fix-1',
          description: 'Academia',
          amount: 300,
          date: '2025-10-10',
          isFixed: true,
          recurrence: 'mensal',
        }),
        // Despesa pontual em Nov/2025: +600
        makeTx({
          id: 'one-1',
          description: 'Manutenção',
          amount: 600,
          date: '2025-11-15',
        }),
        // Despesa no mês selecionado (Jan/2026): não deve entrar na média anterior
        makeTx({
          id: 'curr-1',
          description: 'IPVA',
          amount: 2000,
          date: '2026-01-10',
        }),
      ];

      // Mês selecionado: Janeiro (0) de 2026 -> verifica Dez/2025 (300), Nov/2025 (900), Out/2025 (300) = 1500 / 3 = 500
      expect(calculatePreviousMonthsAverageExpense(expenses, 0, 2026, 3)).toBe(500);
      // Últimos 2 meses: Dez/2025 (300) + Nov/2025 (900) = 1200 / 2 = 600
      expect(calculatePreviousMonthsAverageExpense(expenses, 0, 2026, 2)).toBe(600);
      // Sem despesas
      expect(calculatePreviousMonthsAverageExpense([], 0, 2026)).toBe(0);
    });
  });

  describe('removeSeriesItemsById, removeSeriesItemsByIds & partitionBulkUpdateTargets', () => {
    it('remove todos os itens de uma série a partir de qualquer membro', () => {
      const parentId = '507f1f77bcf86cd799439011';
      const list = [
        makeTx({ id: parentId, description: 'Parcela 1' }),
        makeTx({ id: 'child-2', recurrence: parentId, description: 'Parcela 2' }),
        makeTx({ id: 'other', description: 'Avulsa' }),
      ];

      expect(removeSeriesItemsById(list, 'child-2').map((t) => t.id)).toEqual(['other']);
      expect(removeSeriesItemsByIds(list, [parentId]).map((t) => t.id)).toEqual(['other']);
    });

    it('particiona seleções em itens virtuais, despesas concretas e receitas concretas', () => {
      const virtual = makeTx({ id: 'v1', date: '2026-07-10', originalDate: '2026-06-10' });
      const concreteExp = makeTx({ id: 'e1', type: 'expense', date: '2026-07-12' });
      const concreteInc = makeTx({ id: 'i1', type: 'income', date: '2026-07-05' });

      const result = partitionBulkUpdateTargets(
        [virtual, concreteExp, concreteInc],
        ['v1__2026-07-10', 'e1', 'i1']
      );
      expect(result.txsToUpdate).toHaveLength(3);
      expect(result.virtualItems.map((t) => t.id)).toEqual(['v1']);
      expect(result.concreteExpenses.map((t) => t.id)).toEqual(['e1']);
      expect(result.concreteIncomes.map((t) => t.id)).toEqual(['i1']);
    });
  });
});
