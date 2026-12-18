import { useEffect, useRef, useState, type DependencyList, type RefObject } from 'react';
import { animate, type JSAnimation } from 'animejs';
import {
  animateChartSweep,
  animateProgressBars,
  animateSparkBars,
  animateStaggerElements,
  prefersReducedMotion,
  type StaggerRevealOptions,
} from '../lib/animeEffects';

export interface AnimatedNumberOptions {
  duration?: number;
  decimals?: number;
}

/**
 * Interpola suavemente um número (moeda, percentual ou contador) usando animejs
 * sempre que o valor muda (ex.: troca de mês, baixa de fatura ou filtro).
 */
export function useAnimatedNumber(
  targetValue: number,
  options: AnimatedNumberOptions = {}
): number {
  const { duration = 560, decimals = 2 } = options;
  const safeTarget = Number.isFinite(targetValue) ? targetValue : 0;
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);
  const currentRef = useRef<number>(safeTarget);
  const isFirstRenderRef = useRef(true);

  useEffect(() => {
    const startFrom = isFirstRenderRef.current ? 0 : currentRef.current;
    isFirstRenderRef.current = false;

    if (prefersReducedMotion() || Math.abs(safeTarget - startFrom) < 0.0001) {
      currentRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const factor = 10 ** decimals;
    const state = { val: startFrom };

    const anim: JSAnimation = animate(state, {
      val: safeTarget,
      duration,
      ease: 'outQuint',
      onUpdate: () => {
        const rounded = Math.round(state.val * factor) / factor;
        if (rounded !== currentRef.current) {
          currentRef.current = rounded;
          setDisplayValue(rounded);
        }
      },
      onComplete: () => {
        currentRef.current = safeTarget;
        setDisplayValue(safeTarget);
      },
    });

    return () => {
      anim.cancel();
    };
  }, [safeTarget, duration, decimals]);

  return displayValue;
}

/**
 * Dispara uma entrada escalonada (stagger) com animejs nos filhos selecionados.
 */
export function useStaggerReveal(
  containerRef: RefObject<HTMLElement | null>,
  selector: string,
  deps: DependencyList,
  options?: StaggerRevealOptions
): void {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const anim = animateStaggerElements(containerRef.current, selector, optionsRef.current);
    return () => {
      anim?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Anima barras de sparkline crescendo de baixo para cima em onda.
 */
export function useSparkBarsReveal(
  containerRef: RefObject<HTMLElement | null>,
  deps: DependencyList,
  selector = '[data-anime-spark-bar]'
): void {
  useEffect(() => {
    const anim = animateSparkBars(containerRef.current, selector);
    return () => {
      anim?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Anima barras de progresso horizontal crescendo suavemente.
 */
export function useProgressBarsReveal(
  containerRef: RefObject<HTMLElement | null>,
  deps: DependencyList,
  selector = '[data-anime-progress]'
): void {
  useEffect(() => {
    const anim = animateProgressBars(containerRef.current, selector);
    return () => {
      anim?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Varredura suave da esquerda para a direita em gráficos (clip-path sweep).
 */
export function useChartSweep(
  targetRef: RefObject<HTMLElement | null>,
  deps: DependencyList,
  options?: { duration?: number; delay?: number }
): void {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const el = targetRef.current;
    const anim = animateChartSweep(el, optionsRef.current);
    return () => {
      anim?.cancel();
      if (el) {
        el.style.clipPath = '';
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
