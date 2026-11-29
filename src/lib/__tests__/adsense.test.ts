import { describe, it, expect } from 'vitest';
import { isValidAdSenseClient, isValidAdSenseSlot, getPublicPageFromPath } from '../adsense';

describe('Google AdSense & rotas públicas legais', () => {
  it('valida publisher ID e slot IDs do Google AdSense com segurança', () => {
    expect(isValidAdSenseClient('ca-pub-1234567890123456')).toBe(true);
    expect(isValidAdSenseClient('pub-1234567890123456')).toBe(false);
    expect(isValidAdSenseClient('javascript:alert(1)')).toBe(false);

    expect(isValidAdSenseSlot('1234567890')).toBe(true);
    expect(isValidAdSenseSlot('abc123')).toBe(false);
    expect(isValidAdSenseSlot('')).toBe(false);
  });

  it('resolve rotas públicas (/privacidade, /termos, /sobre) corretamente', () => {
    expect(getPublicPageFromPath('/privacidade')).toBe('privacidade');
    expect(getPublicPageFromPath('/privacy/')).toBe('privacidade');
    expect(getPublicPageFromPath('/termos')).toBe('termos');
    expect(getPublicPageFromPath('/sobre')).toBe('sobre');
    expect(getPublicPageFromPath('/')).toBeNull();
    expect(getPublicPageFromPath('/dashboard')).toBeNull();
  });
});
