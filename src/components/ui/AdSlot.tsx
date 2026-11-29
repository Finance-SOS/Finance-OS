import React, { useEffect, useRef } from 'react';
import {
  ADSENSE_CLIENT,
  ADSENSE_TEST_MODE,
  ensureAdSenseScript,
  isValidAdSenseSlot,
} from '../../lib/adsense';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

interface AdSlotProps {
  slot: string;
  format?: 'auto' | 'horizontal' | 'rectangle';
  className?: string;
  label?: string;
}

/**
 * Container responsivo para blocos do Google AdSense.
 * Quando VITE_ADSENSE_CLIENT ou o ID do slot não estão configurados, não renderiza nada.
 */
export const AdSlot: React.FC<AdSlotProps> = ({
  slot,
  format = 'auto',
  className = '',
  label = 'Publicidade',
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);

  const canRender = Boolean(ADSENSE_CLIENT) && isValidAdSenseSlot(slot);

  useEffect(() => {
    if (!canRender || pushedRef.current) return;
    ensureAdSenseScript();

    try {
      const el = insRef.current;
      if (el && el.getAttribute('data-adsbygoogle-status')) {
        pushedRef.current = true;
        return;
      }
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch {
      // Ignora bloqueadores de anúncio ou carregamento offline sem quebrar a interface
    }
  }, [canRender, slot]);

  if (!canRender) return null;

  return (
    <aside
      aria-label={label}
      className={`print:hidden w-full rounded-2xl bg-white/80 dark:bg-[#13151a]/80 border border-zinc-200/80 dark:border-[#242730] px-3 py-2.5 overflow-hidden ${className}`}
    >
      <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 text-center mb-1.5 select-none">
        {label}
      </div>
      <ins
        ref={insRef}
        className="adsbygoogle block w-full min-h-[90px]"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
        {...(ADSENSE_TEST_MODE ? { 'data-adtest': 'on' } : {})}
      />
    </aside>
  );
};
