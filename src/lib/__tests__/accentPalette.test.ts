import { describe, it, expect } from 'vitest';
import {
  normalizeAccentTheme,
  getAccentHex,
  buildAccentScale,
  buildHeroScale,
  ACCENT_SCALE_KEYS,
  HERO_SCALE_KEYS,
} from '../accentPalette';

describe('accentPalette', () => {
  it('aceita temas nomeados e cores hex personalizadas e rejeita entradas inválidas', () => {
    expect(normalizeAccentTheme('emerald')).toBe('emerald');
    expect(normalizeAccentTheme('  #7C3AED ')).toBe('#7c3aed');
    expect(normalizeAccentTheme('javascript:alert(1)')).toBe('indigo');
    expect(normalizeAccentTheme('#fff')).toBe('indigo');
    expect(normalizeAccentTheme(null)).toBe('indigo');
  });

  it('resolve hex corretamente e gera escalas completas de acento e hero', () => {
    expect(getAccentHex('indigo')).toBe('#156773');
    expect(getAccentHex('#9333ea')).toBe('#9333ea');

    const scale = buildAccentScale('#9333ea');
    expect(scale['--accent-600']).toBe('#9333ea');
    for (const key of ACCENT_SCALE_KEYS) {
      expect(scale[key]).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(scale['--accent-50']).not.toBe(scale['--accent-950']);

    const hero = buildHeroScale('#9333ea');
    for (const key of HERO_SCALE_KEYS) {
      expect(hero[key]).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(hero['--hero-stop-1']).not.toBe(hero['--hero-stop-4']);
  });
});
