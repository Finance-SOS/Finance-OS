import { useEffect, useLayoutEffect, useRef } from 'react';
import { animateSlideIndicator, pulseElement } from '../../lib/animeEffects';
import { NAV_TABS, type AppTab } from './headerUtils';

interface HeaderNavigationProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;
}

export function HeaderNavigation({ currentTab, setCurrentTab }: HeaderNavigationProps) {
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const buttonRefs = useRef<Partial<Record<AppTab, HTMLButtonElement | null>>>({});
  const initializedRef = useRef(false);

  useLayoutEffect(() => {
    const activeBtn = buttonRefs.current[currentTab] ?? null;
    const anim = animateSlideIndicator(
      indicatorRef.current,
      activeBtn,
      navRef.current,
      !initializedRef.current
    );
    initializedRef.current = true;
    return () => {
      anim?.cancel();
    };
  }, [currentTab]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;

    const syncInstant = () => {
      const activeBtn = buttonRefs.current[currentTab] ?? null;
      animateSlideIndicator(indicatorRef.current, activeBtn, navEl, true);
    };

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(syncInstant);
      observer.observe(navEl);
      for (const tab of NAV_TABS) {
        const btn = buttonRefs.current[tab.id];
        if (btn) observer.observe(btn);
      }
    }

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) syncInstant();
      });
    }

    window.addEventListener('resize', syncInstant);
    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener('resize', syncInstant);
    };
  }, [currentTab]);

  return (
    <nav
      ref={navRef}
      data-tour="desktop-nav"
      aria-label="Navegação principal"
      className="relative hidden lg:flex items-center gap-0.5 xl:gap-1 p-1 xl:p-1.5 rounded-full bg-white/12 border border-white/20 backdrop-blur-md shadow-sm shrink-0 xl:justify-self-center"
    >
      {/* Pílula deslizante animada pelo animejs */}
      <span
        ref={indicatorRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 rounded-full bg-white shadow-sm opacity-0"
      />

      {NAV_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentTab === tab.id;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              buttonRefs.current[tab.id] = el;
            }}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={(e) => {
              pulseElement(e.currentTarget, 'subtle');
              setCurrentTab(tab.id);
            }}
            className={`relative z-10 flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 xl:py-2 rounded-full text-xs xl:text-[13px] transition-colors duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
              isActive
                ? 'text-indigo-900 font-semibold'
                : 'text-white/80 hover:text-white hover:bg-white/10 font-medium'
            }`}
          >
            <Icon
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive ? 'text-indigo-600 stroke-[2.3] scale-105' : 'text-white/75 stroke-[1.9]'
              }`}
            />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
