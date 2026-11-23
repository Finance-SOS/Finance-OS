import { describe, it, expect } from 'vitest';
import {
  isValidIsoDate,
  sanitizeAmount,
  sanitizeFinancialEntry,
  sanitizeFolderName,
  sanitizeSavingsBlocks,
} from '../validators';

describe('API validators', () => {
  it('valida datas ISO reais e rejeita datas inválidas', () => {
    expect(isValidIsoDate('2026-11-23')).toBe(true);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('23/11/2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('sanitiza valores monetários', () => {
    expect(sanitizeAmount('123,456')).toBe(123.46);
    expect(sanitizeAmount(50)).toBe(50);
    expect(sanitizeAmount(-10)).toBeNull();
    expect(sanitizeAmount('abc')).toBeNull();
  });

  it('sanitiza lançamento financeiro com whitelist e força tipo correto', () => {
    const res = sanitizeFinancialEntry(
      {
        date: '2026-11-23',
        description: '  Salário Mensal  ',
        amount: '3500,50',
        type: 'expense',
        group: '  Trabalho ',
        __proto__: { admin: true },
        extraForbiddenField: 'hack',
      },
      'income'
    );
    expect(res.error).toBeUndefined();
    expect(res.data?.type).toBe('income');
    expect(res.data?.description).toBe('Salário Mensal');
    expect(res.data?.amount).toBe(3500.5);
    expect(res.data?.group).toBe('Trabalho');
    expect((res.data as any)?.extraForbiddenField).toBeUndefined();
  });

  it('rejeita lançamento com valor zero ou data inválida', () => {
    expect(sanitizeFinancialEntry({ date: '2026-11-23', amount: 0 }, 'expense').error).toBeDefined();
    expect(sanitizeFinancialEntry({ date: 'invalid', amount: 100 }, 'expense').error).toBeDefined();
  });

  it('sanitiza nome de pasta e blocos de metas de economia', () => {
    expect(sanitizeFolderName('  Viagem Salvador  ')).toBe('Viagem Salvador');
    expect(sanitizeFolderName('   ')).toBeNull();

    const blocks = sanitizeSavingsBlocks([
      { index: 1, amount: -50, saved: true, savedAt: '2026-11-23' },
      { amount: 100, saved: false, savedAt: '2026-11-23' },
    ]);
    expect(blocks[0]).toEqual({ index: 1, amount: 0, saved: true, savedAt: '2026-11-23' });
    expect(blocks[1]).toEqual({ index: 2, amount: 100, saved: false, savedAt: undefined });
  });
});
