import { describe, it, expect } from 'vitest';
import { parseSignedBalanceInput } from '../../components/header/EditBalanceModal';
import { sanitizePreferences } from '../settings/preferences';

describe('Edit current cash balance helpers', () => {
  it('parses positive, zero, and negative PT-BR and EN-US currency inputs', () => {
    expect(parseSignedBalanceInput('1.500,75')).toBe(1500.75);
    expect(parseSignedBalanceInput('1.500')).toBe(1500);
    expect(parseSignedBalanceInput('12.000')).toBe(12000);
    expect(parseSignedBalanceInput('0.500')).toBe(0.5);
    expect(parseSignedBalanceInput('R$ 2.340,00')).toBe(2340);
    expect(parseSignedBalanceInput('-350,50')).toBe(-350.5);
    expect(parseSignedBalanceInput('1,250.50')).toBe(1250.5);
    expect(parseSignedBalanceInput('0')).toBe(0);
    expect(parseSignedBalanceInput('-0,00')).toBe(0);
    expect(parseSignedBalanceInput('')).toBeNull();
    expect(parseSignedBalanceInput('abc')).toBeNull();
    expect(parseSignedBalanceInput('999999999999')).toBeNull();
  });

  it('sanitizes cashBalanceAdjustment, cashBalanceMode and manualCashBalance safely', () => {
    expect(sanitizePreferences({ cashBalanceAdjustment: 420.129 }).cashBalanceAdjustment).toBe(420.13);
    expect(sanitizePreferences({ cashBalanceAdjustment: -125.5 }).cashBalanceAdjustment).toBe(-125.5);
    expect(sanitizePreferences({ cashBalanceAdjustment: Number.POSITIVE_INFINITY }).cashBalanceAdjustment).toBe(0);
    expect(sanitizePreferences({}).cashBalanceAdjustment).toBe(0);

    expect(sanitizePreferences({ cashBalanceMode: 'manual', manualCashBalance: 1850.567 })).toMatchObject({
      cashBalanceMode: 'manual',
      manualCashBalance: 1850.57,
    });
    expect(sanitizePreferences({ cashBalanceMode: 'invalid', manualCashBalance: Number.NaN })).toMatchObject({
      cashBalanceMode: 'auto',
      manualCashBalance: 0,
    });
  });
});
