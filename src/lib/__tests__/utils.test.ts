import { describe, it, expect } from 'vitest';
import {
  getCurrencySymbol,
  formatCurrency,
  formatCompactCurrency,
  formatDate,
  getLocalISODate,
} from '../utils';

describe('utils formatting helpers', () => {
  it('retorna símbolos corretos para cada moeda suportada', () => {
    expect(getCurrencySymbol('BRL')).toBe('R$');
    expect(getCurrencySymbol('USD')).toBe('$');
    expect(getCurrencySymbol('EUR')).toBe('€');
    expect(getCurrencySymbol('GBP')).toBe('£');
  });

  it('formata valores compactos com sufixos k e M respeitando sinal e moeda', () => {
    expect(formatCompactCurrency(0, 'BRL')).toBe('R$0');
    expect(formatCompactCurrency(750, 'BRL')).toBe('R$750');
    expect(formatCompactCurrency(2500, 'BRL')).toBe('R$2.5k');
    expect(formatCompactCurrency(-1200, 'USD')).toBe('-$1.2k');
    expect(formatCompactCurrency(1_500_000, 'EUR')).toBe('€1.5M');
  });

  it('trata NaN/Infinity com segurança em formatCurrency', () => {
    expect(formatCurrency(Number.NaN)).toContain('0,00');
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toContain('0,00');
  });

  it('formata datas ISO curtas e gera data local YYYY-MM-DD', () => {
    expect(formatDate('2026-11-23')).toBe('11/26');
    expect(formatDate('')).toBe('-');
    expect(getLocalISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
