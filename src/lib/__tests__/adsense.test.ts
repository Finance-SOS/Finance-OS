import { describe, it, expect } from 'vitest';
import {
  isValidAdSenseClient,
  isValidAdSenseSlot,
  getPublicPageFromPath,
  getGuideSlugFromPath,
  isAdSenseEligiblePublicPage,
} from '../adsense';
import { FINANCIAL_GUIDES, getGuideBySlug } from '../financialGuides';
import {
  calculateCompoundInterest,
  calculateBudget503020,
  calculateEmergencyFund,
  calculateCashVsInstallment,
  calculatePriceFinancing,
} from '../publicCalculators';

describe('Google AdSense & rotas públicas', () => {
  it('valida publisher ID e slot IDs do Google AdSense com segurança', () => {
    expect(isValidAdSenseClient('ca-pub-1234567890123456')).toBe(true);
    expect(isValidAdSenseClient('pub-1234567890123456')).toBe(false);
    expect(isValidAdSenseClient('javascript:alert(1)')).toBe(false);

    expect(isValidAdSenseSlot('1234567890')).toBe(true);
    expect(isValidAdSenseSlot('abc123')).toBe(false);
    expect(isValidAdSenseSlot('')).toBe(false);
  });

  it('resolve rotas públicas (/guias, /calculadoras, /privacidade, /termos, /sobre) corretamente', () => {
    expect(getPublicPageFromPath('/guias')).toBe('guias');
    expect(getPublicPageFromPath('/guias/metodo-50-30-20')).toBe('guias');
    expect(getGuideSlugFromPath('/guias/metodo-50-30-20')).toBe('metodo-50-30-20');
    expect(getGuideSlugFromPath('/guias')).toBeNull();
    expect(getPublicPageFromPath('/calculadoras')).toBe('calculadoras');
    expect(getPublicPageFromPath('/privacidade')).toBe('privacidade');
    expect(getPublicPageFromPath('/privacy/')).toBe('privacidade');
    expect(getPublicPageFromPath('/termos')).toBe('termos');
    expect(getPublicPageFromPath('/sobre')).toBe('sobre');
    expect(getPublicPageFromPath('/')).toBeNull();
    expect(getPublicPageFromPath('/dashboard')).toBeNull();
  });

  it('permite anúncios apenas em páginas públicas com conteúdo editorial/ferramentas (nunca em páginas legais)', () => {
    expect(isAdSenseEligiblePublicPage('guias')).toBe(true);
    expect(isAdSenseEligiblePublicPage('calculadoras')).toBe(true);
    expect(isAdSenseEligiblePublicPage('privacidade')).toBe(false);
    expect(isAdSenseEligiblePublicPage('termos')).toBe(false);
    expect(isAdSenseEligiblePublicPage('cookies')).toBe(false);
    expect(isAdSenseEligiblePublicPage('sobre')).toBe(false);
  });

  it('oferece 12 guias financeiros estruturados e acessíveis por slug', () => {
    expect(FINANCIAL_GUIDES.length).toBeGreaterThanOrEqual(12);
    for (const guide of FINANCIAL_GUIDES) {
      expect(getGuideBySlug(guide.slug)?.title).toBe(guide.title);
      expect(guide.sections.length).toBeGreaterThanOrEqual(2);
      expect(guide.keyTakeaways.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('calcula todas as 5 calculadoras financeiras públicas corretamente', () => {
    const compound = calculateCompoundInterest(1000, 400, 10, 10);
    expect(compound.totalInvested).toBe(49000);
    expect(compound.finalAmount).toBeGreaterThan(80000);
    expect(compound.totalInterest).toBeCloseTo(compound.finalAmount - compound.totalInvested, 2);

    const split = calculateBudget503020(4000);
    expect(split).toEqual({ needs: 2000, wants: 1200, goals: 800 });

    const emergency = calculateEmergencyFund(3000, 'clt', 600);
    expect(emergency).toEqual({ recommendedMonths: 6, targetAmount: 18000, monthsToReach: 30 });

    const cashVs = calculateCashVsInstallment(3000, 10, 10, 10);
    expect(cashVs.cashPrice).toBe(2700);
    expect(cashVs.bestOption).toBe('cash');
    expect(cashVs.savingsAmount).toBeGreaterThan(150);

    const price = calculatePriceFinancing(40000, 1.8, 48);
    expect(price.monthlyPayment).toBeGreaterThan(1200);
    expect(price.totalInterest).toBeGreaterThan(19000);
  });
});
