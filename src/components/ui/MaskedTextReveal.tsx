import { useLayoutEffect, useRef } from 'react';
import { animateMaskedWords } from '../../lib/animeEffects';

interface MaskedTextRevealProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'span';
  className?: string;
  accentLastWordClassName?: string;
  delayStep?: number;
  duration?: number;
  startDelay?: number;
}

/**
 * Revela um título palavra por palavra deslizando da linha de base com máscara (overflow-hidden),
 * inspirado na tipografia animada da Squire Finance AI.
 */
export function MaskedTextReveal({
  text,
  as: Tag = 'h1',
  className = '',
  accentLastWordClassName,
  delayStep = 48,
  duration = 580,
  startDelay = 10,
}: MaskedTextRevealProps) {
  const containerRef = useRef<HTMLHeadingElement | null>(null);
  const words = text.trim().split(/\s+/).filter(Boolean);

  useLayoutEffect(() => {
    const anim = animateMaskedWords(containerRef.current, '[data-anime-word]', {
      delayStep,
      duration,
      startDelay,
    });
    return () => {
      anim?.cancel();
    };
  }, [text, delayStep, duration, startDelay]);

  return (
    <Tag
      ref={containerRef as React.RefObject<never>}
      aria-label={text}
      className={className}
    >
      {words.map((word, index) => {
        const isLast = index === words.length - 1;
        return (
          <span
            key={`${text}-${index}`}
            aria-hidden="true"
            className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]"
          >
            <span
              data-anime-word
              className={`inline-block will-change-transform ${
                isLast && accentLastWordClassName ? accentLastWordClassName : ''
              }`}
            >
              {word}
            </span>
            {!isLast ? '\u00A0' : ''}
          </span>
        );
      })}
    </Tag>
  );
}
