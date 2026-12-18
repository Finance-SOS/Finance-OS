import { describe, expect, it } from 'vitest';
import {
  animateChartSweep,
  animateMaskedWords,
  animateProgressBars,
  animateSlideIndicator,
  animateSparkBars,
  animateStaggerElements,
  celebrateBurst,
  prefersReducedMotion,
  pulseElement,
} from '../animeEffects';

describe('animeEffects utilities', () => {
  it('defaults to reduced-motion safe mode when window is unavailable (SSR / Node)', () => {
    expect(prefersReducedMotion()).toBe(true);
  });

  it('safely returns null and never throws when called with null elements', () => {
    expect(animateStaggerElements(null, '[data-item]', { blurPx: 8 })).toBeNull();
    expect(animateMaskedWords(null)).toBeNull();
    expect(animateChartSweep(null)).toBeNull();
    expect(animateSparkBars(null)).toBeNull();
    expect(animateProgressBars(null)).toBeNull();
    expect(pulseElement(null, 'pop')).toBeNull();
    expect(animateSlideIndicator(null, null, null)).toBeNull();
    expect(() => celebrateBurst(null)).not.toThrow();
  });

  it('positions indicator immediately without animation when instant=true or reduced motion', () => {
    const indicator = {
      style: { transform: '', width: '', opacity: '0' },
    } as unknown as HTMLElement;
    const target = {
      offsetLeft: 124,
      offsetWidth: 96,
    } as unknown as HTMLElement;
    const container = {} as unknown as HTMLElement;

    const anim = animateSlideIndicator(indicator, target, container, true);
    expect(anim).toBeNull();
    expect(indicator.style.transform).toBe('translateX(124px)');
    expect(indicator.style.width).toBe('96px');
    expect(indicator.style.opacity).toBe('1');
  });
});
