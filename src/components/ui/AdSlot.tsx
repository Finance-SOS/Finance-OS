import React, { useEffect, useRef } from 'react';
import {
  ADSENSE_CLIENT,
  ADSENSE_TEST_MODE,
  ensureAdSenseScript,
  isAdSenseEnabled,
  isValidAdSenseSlot,
} from '../../lib/adsense';
import { openCookiePreferencesModal, useCookieConsent } from '../../lib/consent';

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
 * - Não renderiza nem carrega scripts de terceiros se VITE_ADSENSE_CLIENT/slot estiverem ausentes
 *   OU se o titular ainda não consentiu com cookies de publicidade (LGPD).
 * - Identifica claramente o bloco como "Publicidade" com acesso direto às preferências de consentimento.
 */
export const AdSlot: React.FC<AdSlotProps> = ({
  slot,
  format = 'auto',
  className = '',
  label = 'Publicidade',
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);
  const { consent } = useCookieConsent();

  const canRender =
    isAdSenseEnabled() &&
    isValidAdSenseSlot(slot) &&
    consent.decided &&
    consent.ads === true;

  useEffect(() => {
    if (!canRender || pushedRef.current) return;
    if (!ensureAdSenseScript()) return;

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
      <div className="flex items-center justify-between gap-2 text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-1.5 select-none">
        <span>{label}</span>
        <button
          type="button"
          onClick={openCookiePreferencesModal}
          className="normal-case tracking-normal text-[10px] text-zinc-400 hover:text-indigo-500 dark:hover:text-indigo-400 underline cursor-pointer"
        >
          Preferências de anúncios
        </button>
      </div>
      <ins
        ref={insRef}
        className="adsbygoogle block w-full min-h-22.5"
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
