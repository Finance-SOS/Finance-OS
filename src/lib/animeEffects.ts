import { animate, stagger, spring, type AnimationParams, type JSAnimation } from 'animejs';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  try {
    if (
      typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-reduced-motion') === 'true'
    ) {
      return true;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export interface StaggerRevealOptions {
  delayStep?: number;
  maxDelay?: number;
  duration?: number;
  translateY?: number;
  scaleFrom?: number;
  blurPx?: number;
  from?: 'first' | 'last' | 'center';
}

/**
 * Anima um conjunto de elementos em cascata suave usando animejs.
 * Suporta o efeito óptico blur-to-sharp (estilo Squire) quando `blurPx > 0`.
 * Retorna o handle da animação para cancelamento/limpeza no React.
 */
export function animateStaggerElements(
  container: HTMLElement | null,
  selector: string,
  options: StaggerRevealOptions = {}
): JSAnimation | null {
  if (!container || prefersReducedMotion()) return null;
  const targets = Array.from(container.querySelectorAll<HTMLElement>(selector));
  if (targets.length === 0) return null;

  const {
    delayStep = 48,
    maxDelay = 360,
    duration = 600,
    translateY = 16,
    scaleFrom = 0.988,
    blurPx = 0,
    from = 'first',
  } = options;

  const effectiveStep =
    targets.length > 1
      ? Math.min(delayStep, Math.max(14, Math.floor(maxDelay / (targets.length - 1))))
      : delayStep;

  const params: AnimationParams = {
    opacity: [0, 1],
    translateY: [translateY, 0],
    scale: [scaleFrom, 1],
    duration,
    delay: stagger(effectiveStep, { from }),
    ease: 'outQuint',
  };

  if (blurPx > 0) {
    params.filter = [`blur(${blurPx}px)`, 'blur(0px)'];
    params.onComplete = () => {
      targets.forEach((el) => {
        el.style.filter = '';
      });
    };
  }

  return animate(targets, params);
}

/**
 * Revela títulos palavra por palavra deslizando da linha de base com máscara (overflow-hidden).
 */
export function animateMaskedWords(
  container: HTMLElement | null,
  selector = '[data-anime-word]',
  options: { delayStep?: number; duration?: number; startDelay?: number } = {}
): JSAnimation | null {
  if (!container || prefersReducedMotion()) return null;
  const words = Array.from(container.querySelectorAll<HTMLElement>(selector));
  if (words.length === 0) return null;

  const { delayStep = 48, duration = 580, startDelay = 10 } = options;

  return animate(words, {
    translateY: ['112%', '0%'],
    opacity: [0, 1],
    duration,
    delay: stagger(delayStep, { start: startDelay }),
    ease: 'outQuint',
  });
}

/**
 * Varredura suave da esquerda para a direita em gráficos (clip-path inset) sem cortar tooltips ao finalizar.
 */
export function animateChartSweep(
  el: HTMLElement | null,
  options: { duration?: number; delay?: number } = {}
): JSAnimation | null {
  if (!el || prefersReducedMotion()) return null;
  const { duration = 840, delay = 60 } = options;

  return animate(el, {
    clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'],
    opacity: [0.35, 1],
    duration,
    delay,
    ease: 'outQuint',
    onComplete: () => {
      el.style.clipPath = '';
    },
  });
}

/**
 * Anima barras verticais de sparkline crescendo de baixo para cima em onda.
 */
export function animateSparkBars(
  container: HTMLElement | null,
  selector = '[data-anime-spark-bar]'
): JSAnimation | null {
  if (!container || prefersReducedMotion()) return null;
  const bars = Array.from(container.querySelectorAll<HTMLElement>(selector));
  if (bars.length === 0) return null;

  bars.forEach((bar) => {
    bar.style.transformOrigin = 'bottom center';
  });

  return animate(bars, {
    scaleY: [0.22, 1],
    opacity: [0.3, 1],
    duration: 640,
    delay: stagger(22, { from: 'first' }),
    ease: 'outQuint',
  });
}

/**
 * Anima barras de progresso crescendo da esquerda para a direita com desaceleração fluida.
 */
export function animateProgressBars(
  container: HTMLElement | null,
  selector = '[data-anime-progress]'
): JSAnimation | null {
  if (!container || prefersReducedMotion()) return null;
  const bars = Array.from(container.querySelectorAll<HTMLElement>(selector));
  if (bars.length === 0) return null;

  bars.forEach((bar) => {
    bar.style.transformOrigin = 'left center';
  });

  return animate(bars, {
    scaleX: [0, 1],
    duration: 780,
    delay: stagger(50),
    ease: 'outQuint',
  });
}

/**
 * Micro-interação tátil (pop suave) em botões, badges ou cards clicados.
 */
export function pulseElement(
  el: HTMLElement | null,
  variant: 'pop' | 'subtle' | 'attention' = 'pop'
): JSAnimation | null {
  if (!el || prefersReducedMotion()) return null;

  if (variant === 'subtle') {
    return animate(el, {
      scale: [1, 1.022, 1],
      duration: 300,
      ease: 'outCubic',
    });
  }

  if (variant === 'attention') {
    return animate(el, {
      scale: [1, 1.055, 0.985, 1.02, 1],
      duration: 560,
      ease: 'outQuint',
    });
  }

  return animate(el, {
    scale: [0.96, 1.035, 1],
    ease: spring({ bounce: 0.22, duration: 400 }),
  });
}

/**
 * Desliza suavemente a pílula indicadora da aba ativa na barra de navegação.
 */
export function animateSlideIndicator(
  indicator: HTMLElement | null,
  target: HTMLElement | null,
  container: HTMLElement | null,
  instant = false
): JSAnimation | null {
  if (!indicator || !target || !container) return null;

  const left = target.offsetLeft;
  const top = target.offsetTop;
  const width = target.offsetWidth;
  const height = target.offsetHeight;

  if (width === 0 || height === 0) return null;

  indicator.style.top = `${top}px`;
  indicator.style.height = `${height}px`;

  if (instant || prefersReducedMotion()) {
    indicator.style.transform = `translateX(${left}px)`;
    indicator.style.width = `${width}px`;
    indicator.style.opacity = '1';
    return null;
  }

  return animate(indicator, {
    translateX: left,
    width,
    opacity: 1,
    duration: 460,
    ease: 'outQuint',
  });
}

/**
 * Explosão leve de partículas (confete minimalista) ao quitar uma fatura ou marcar um bloco de meta.
 * Totalmente não-intrusiva (`pointer-events: none`) e auto-removida do DOM ao concluir.
 */
export function celebrateBurst(
  originEl: HTMLElement | null,
  accentColor = '#10b981',
  particleCount = 12
): void {
  if (!originEl || typeof document === 'undefined' || prefersReducedMotion()) return;

  const rect = originEl.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.position = 'fixed';
  layer.style.left = '0';
  layer.style.top = '0';
  layer.style.width = '100vw';
  layer.style.height = '100vh';
  layer.style.pointerEvents = 'none';
  layer.style.zIndex = '9999';
  layer.style.overflow = 'hidden';

  const palette = [accentColor, '#34d399', '#fbbf24', '#38bdf8', '#ffffff'];
  const particles: HTMLSpanElement[] = [];

  for (let i = 0; i < particleCount; i++) {
    const dot = document.createElement('span');
    const size = 4 + (i % 3) * 2;
    dot.style.position = 'fixed';
    dot.style.left = `${cx - size / 2}px`;
    dot.style.top = `${cy - size / 2}px`;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.borderRadius = i % 2 === 0 ? '9999px' : '2px';
    dot.style.backgroundColor = palette[i % palette.length];
    dot.style.willChange = 'transform, opacity';
    layer.appendChild(dot);
    particles.push(dot);
  }

  document.body.appendChild(layer);

  const count = particles.length;
  animate(particles, {
    translateX: (_el: unknown, i = 0) => {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const dist = 28 + Math.random() * 34;
      return Math.cos(angle) * dist;
    },
    translateY: (_el: unknown, i = 0) => {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const dist = 24 + Math.random() * 32;
      return Math.sin(angle) * dist - 10;
    },
    scale: [1.15, 0],
    rotate: () => (Math.random() - 0.5) * 240,
    opacity: [1, 0],
    duration: 560,
    ease: 'outExpo',
    onComplete: () => {
      layer.remove();
    },
  });
}
