import { describe, it, expect } from 'vitest';
import {
  isValidIsoDate,
  sanitizeAmount,
  sanitizeAttachment,
  validateAttachment,
  sanitizeHttpUrl,
  sanitizeFinancialEntry,
  sanitizeFolderName,
  sanitizeSavingsBlocks,
  sanitizeSavingsGoalPayload,
  sanitizeNotePayload,
  sanitizeFuturePurchasePayload,
  sanitizePreferencesPayload,
  sanitizeProfilePayload,
  isRecurringSeriesId,
} from '../validators';
import { parseRequestBody, stripMongoOperators } from '../db';

describe('API validators', () => {
  it('valida datas ISO reais e rejeita datas inválidas', () => {
    expect(isValidIsoDate('2026-11-23')).toBe(true);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('23/11/2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('sanitiza valores monetários inclusive formato brasileiro com separador de milhar', () => {
    expect(sanitizeAmount('123,456')).toBe(123.46);
    expect(sanitizeAmount('1.500,50')).toBe(1500.5);
    expect(sanitizeAmount('12.345.678,90')).toBe(12345678.9);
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
      { index: 3, amount: 'Infinity', saved: false },
      { index: 4, amount: 1e309, saved: false },
    ]);
    expect(blocks[0]).toEqual({ index: 1, amount: 0, saved: true, savedAt: '2026-11-23' });
    expect(blocks[1]).toEqual({ index: 2, amount: 100, saved: false, savedAt: undefined });
    expect(blocks[2]).toEqual({ index: 3, amount: 0, saved: false, savedAt: undefined });
    expect(blocks[3]).toEqual({ index: 4, amount: 0, saved: false, savedAt: undefined });

    const goal = sanitizeSavingsGoalPayload({
      title: 'Reserva',
      targetDate: '2027-12-15',
      blocks: [{ index: 1, amount: 'Infinity', saved: false }],
    });
    expect(Number.isFinite(goal.targetAmount)).toBe(true);
    expect(goal.targetAmount).toBe(0);
    expect(goal.targetDate).toBe('2027-12-15');

    const clearedGoal = sanitizeSavingsGoalPayload({ targetDate: '' }, { partial: true });
    expect(clearedGoal.targetDate).toBe('');

    const invalidDateGoal = sanitizeSavingsGoalPayload({ targetDate: '99/99/2027' }, { partial: true });
    expect(invalidDateGoal.targetDate).toBeUndefined();
  });

  it('remove operadores NoSQL ($unset, $gt, __proto__) no parseRequestBody', () => {
    const raw = JSON.stringify({
      title: 'Nota Segura',
      $unset: { password: 1 },
      nested: { $gt: 0, ok: 'sim' },
    });
    const parsed = parseRequestBody(raw);
    expect(parsed).toEqual({
      title: 'Nota Segura',
      nested: { ok: 'sim' },
    });
    expect(stripMongoOperators([{ $ne: null, a: 1 }])).toEqual([{ a: 1 }]);
  });

  it('sanitiza notas, compras futuras, preferências e perfil com whitelist', () => {
    const note = sanitizeNotePayload({ title: '  Teste ', color: 'invalid', pinned: 1, $set: { x: 1 } });
    expect(note).toEqual({
      title: 'Teste',
      content: '',
      color: 'amber',
      pinned: true,
      category: 'Geral',
    });

    const fp = sanitizeFuturePurchasePayload({
      title: 'TV OLED',
      amount: '4500,90',
      installments: 10,
      targetDate: '2026-12-01',
      priority: 'HIGH',
      status: 'PLANNED',
    });
    expect(fp.error).toBeUndefined();
    expect(fp.data?.amount).toBe(4500.9);
    expect(fp.data?.priority).toBe('high');
    expect(fp.data?.status).toBe('planned');

    const prefs = sanitizePreferencesPayload({
      currency: 'usd',
      accentTheme: 'emerald',
      reminderDays: 999,
      unknownKey: 'hack',
    });
    expect(prefs).toEqual({
      currency: 'USD',
      accentTheme: 'emerald',
      reminderDays: 60,
    });
    expect(sanitizePreferencesPayload({ accentTheme: '#7C3AED' })).toEqual({ accentTheme: '#7c3aed' });
    expect(sanitizePreferencesPayload({ accentTheme: 'red; background:url(x)' })).toEqual({});
    expect(sanitizePreferencesPayload({ cashBalanceAdjustment: -350.456 })).toEqual({
      cashBalanceAdjustment: -350.46,
    });
    expect(sanitizePreferencesPayload({ cashBalanceAdjustment: 'Infinity' })).toEqual({});

    const oversizedAvatar = 'a'.repeat(2 * 1024 * 1024 + 10);
    expect(sanitizeProfilePayload({ avatar: oversizedAvatar }).error).toBeDefined();
    expect(sanitizeProfilePayload({ avatar: 'javascript:alert(1)' }).error).toBeDefined();
    expect(sanitizeProfilePayload({ avatar: 'data:image/svg+xml;base64,PHN2Zz4=' }).error).toBeDefined();
    expect(sanitizeProfilePayload({ name: '  Rafael  ', bio: 'Dev' }).data).toEqual({
      name: 'Rafael',
      bio: 'Dev',
    });
  });

  it('bloqueia esquemas perigosos em anexos e links e limita metas de economia', () => {
    expect(sanitizeAttachment('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeAttachment('data:image/svg+xml;base64,PHN2Zz4=')).toBeUndefined();
    expect(sanitizeAttachment('data:image/png;base64,iVBORw0KGgo=')).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(sanitizeAttachment('https://recibos.exemplo.com/123')).toBe('https://recibos.exemplo.com/123');

    const fpWithXss = sanitizeFuturePurchasePayload({
      title: 'Item',
      amount: 100,
      targetDate: '2026-12-01',
      link: 'javascript:alert(1)',
    });
    expect(fpWithXss.data?.link).toBe('');

    const goal = sanitizeSavingsGoalPayload({
      title: '  Viagem  ',
      color: 'invalid-color',
      blocks: [
        { index: 1, amount: 50.129, saved: true },
        { index: 2, amount: 100, saved: false },
      ],
    });
    expect(goal.title).toBe('Viagem');
    expect(goal.color).toBe('#10b981');
    expect(goal.targetAmount).toBe(150.13);
  });

  it('valida allowlist de URLs/anexos, avatares preset, limpeza de recorrência e series ID', () => {
    expect(sanitizeHttpUrl('https://exemplo.com/a')).toBe('https://exemplo.com/a');
    expect(sanitizeHttpUrl('ftp://exemplo.com/a')).toBe('');
    expect(sanitizeHttpUrl('file:///etc/passwd')).toBe('');
    expect(sanitizeHttpUrl('javascript:alert(1)')).toBe('');

    expect(validateAttachment('javascript:alert(1)').invalid).toBeDefined();
    expect(validateAttachment('data:image/svg+xml;base64,PHN2Zz4=').invalid).toBeDefined();
    expect(validateAttachment('Nota simples de comprovante')).toEqual({ value: 'Nota simples de comprovante' });
    expect(validateAttachment('')).toEqual({ value: '' });

    expect(sanitizeProfilePayload({ avatar: 'preset:avatar-tech' }).data?.avatar).toBe('preset:avatar-tech');
    expect(sanitizeProfilePayload({ avatar: 'preset:../../hack' }).error).toBeDefined();

    const cleared = sanitizeFinancialEntry(
      { date: '2026-11-23', description: 'Teste', amount: 100, recurrence: '' },
      'expense',
      { partial: true }
    );
    expect(cleared.error).toBeUndefined();
    expect(cleared.data?.recurrence).toBe('');

    expect(isRecurringSeriesId('66f1234567890abcdef12345')).toBe(true);
    expect(isRecurringSeriesId('mensal')).toBe(false);
    expect(isRecurringSeriesId('semanal')).toBe(false);
    expect(isRecurringSeriesId('')).toBe(false);
  });
});
