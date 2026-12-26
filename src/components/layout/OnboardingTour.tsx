import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Calendar,
  Check,
  Compass,
  Landmark,
  LayoutGrid,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  ONBOARDING_TOUR_STEPS,
  computeTourCardPosition,
  type OnboardingStepId,
  type SpotlightRect,
} from '../../lib/onboardingTour';
import { triggerNativeHaptic } from '../../lib/nativeAndroid';

export interface OnboardingTourProps {
  isOpen: boolean;
  userName?: string;
  onComplete: () => void;
  onSkip: () => void;
  onStartFirstTransaction?: () => void;
}

const STEP_ICONS: Record<OnboardingStepId, LucideIcon> = {
  welcome: Sparkles,
  navigation: LayoutGrid,
  cash: Landmark,
  'quick-actions': PlusCircle,
  period: Calendar,
  utilities: ShieldCheck,
  assistant: Bot,
};

function findVisibleTarget(selectors?: string[]): HTMLElement | null {
  if (!selectors || selectors.length === 0 || typeof document === 'undefined') return null;

  for (const selector of selectors) {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        parseFloat(style.opacity || '1') > 0
      ) {
        return el;
      }
    }
  }
  return null;
}

export function OnboardingTour({
  isOpen,
  userName,
  onComplete,
  onSkip,
  onStartFirstTransaction,
}: OnboardingTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [cardHeight, setCardHeight] = useState(310);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const cardRef = useRef<HTMLDivElement>(null);
  const totalSteps = ONBOARDING_TOUR_STEPS.length;
  const currentStep = ONBOARDING_TOUR_STEPS[stepIndex] ?? ONBOARDING_TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const firstName = userName?.trim().split(/\s+/)[0] || '';

  // Reinicia sempre no primeiro passo quando o tour for aberto
  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  const measureTarget = useCallback(
    (shouldScroll = false) => {
      if (!isOpen || typeof window === 'undefined') return;
      setViewport({ width: window.innerWidth, height: window.innerHeight });

      const el = findVisibleTarget(currentStep.targetSelectors);
      if (!el) {
        setTargetRect(null);
        return;
      }

      if (shouldScroll) {
        const rawRect = el.getBoundingClientRect();
        const isOutOfView = rawRect.top < 24 || rawRect.bottom > window.innerHeight - 24;
        if (isOutOfView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      }

      const rect = el.getBoundingClientRect();
      const pad = 8;
      setTargetRect({
        top: Math.max(4, rect.top - pad),
        left: Math.max(4, rect.left - pad),
        width: Math.min(window.innerWidth - 8, rect.width + pad * 2),
        height: Math.min(window.innerHeight - 8, rect.height + pad * 2),
      });
    },
    [isOpen, currentStep]
  );

  useLayoutEffect(() => {
    if (!isOpen) return;
    measureTarget(true);

    const rafId = window.requestAnimationFrame(() => {
      measureTarget(false);
      if (cardRef.current) {
        setCardHeight(cardRef.current.offsetHeight);
      }
    });
    const settleTimer = window.setTimeout(() => {
      measureTarget(false);
      if (cardRef.current) {
        setCardHeight(cardRef.current.offsetHeight);
      }
    }, 280);

    const onViewportChange = () => measureTarget(false);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [isOpen, stepIndex, measureTarget]);

  const handleNext = useCallback(() => {
    triggerNativeHaptic('light');
    if (isLast) {
      onComplete();
    } else {
      setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1));
    }
  }, [isLast, onComplete, totalSteps]);

  const handlePrev = useCallback(() => {
    triggerNativeHaptic('light');
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleSkip = useCallback(() => {
    triggerNativeHaptic('light');
    onSkip();
  }, [onSkip]);

  // Navegação completa pelo teclado (Setas, Enter e Escape)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleSkip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isFirst, handleNext, handlePrev, handleSkip]);

  if (!isOpen || typeof document === 'undefined') return null;

  const StepIcon = STEP_ICONS[currentStep.id] ?? Compass;
  const cardWidth = Math.min(410, Math.max(280, viewport.width - 28));
  const position = computeTourCardPosition(
    targetRect,
    viewport,
    { width: cardWidth, height: cardHeight },
    currentStep.placement
  );

  const progressPct = Math.round(((stepIndex + 1) / totalSteps) * 100);
  const titleText =
    currentStep.id === 'welcome' && firstName
      ? `Olá, ${firstName}! Seu dinheiro com clareza`
      : currentStep.title;

  const tourNode = (
    <div
      className="fixed inset-0 z-80 print:hidden"
      role="dialog"
      aria-modal="true"
      data-tour-dialog="true"
      aria-labelledby="onboarding-tour-title"
      aria-describedby="onboarding-tour-description"
    >
      {/* Backdrop clicável (se não houver spotlight, escurece toda a tela; com spotlight, o cutout faz a máscara) */}
      <div
        aria-hidden="true"
        onClick={handleSkip}
        className={`fixed inset-0 transition-opacity duration-300 ${
          targetRect ? 'bg-transparent' : 'bg-slate-950/72 backdrop-blur-[2px]'
        }`}
      />

      {/* Máscara Spotlight ao redor do elemento destacado */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none rounded-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ring-2 ring-emerald-300/90"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow:
              '0 0 0 9999px rgba(6, 17, 23, 0.72), 0 0 0 6px rgba(52, 211, 153, 0.22), 0 12px 32px rgba(0, 0, 0, 0.35)',
          }}
        />
      )}

      {/* Cartão Guiado */}
      <div
        ref={cardRef}
        className="fixed z-10 rounded-3xl bg-(--surface-card) border border-(--border-hairline) shadow-2xl shadow-black/35 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          top: position.top,
          left: position.left,
          width: cardWidth,
          maxHeight: 'calc(100dvh - 28px)',
        }}
      >
        {/* Barra de progresso no topo */}
        <div className="h-1 w-full bg-zinc-100 dark:bg-white/10">
          <div
            className="h-full bg-indigo-600 transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto max-h-[calc(100dvh-36px)]">
          {/* Cabeçalho do passo */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-400/25 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold">
              <StepIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{currentStep.badge}</span>
            </span>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono font-semibold text-zinc-400 dark:text-zinc-500">
                {stepIndex + 1}/{totalSteps}
              </span>
              <button
                type="button"
                onClick={handleSkip}
                aria-label="Fechar tutorial guiado"
                title="Fechar tutorial (Esc)"
                className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Conteúdo */}
          <h2
            id="onboarding-tour-title"
            className="mt-3.5 text-lg font-semibold tracking-tight text-zinc-900 dark:text-white leading-snug"
          >
            {titleText}
          </h2>

          <p
            id="onboarding-tour-description"
            className="mt-2 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300"
          >
            {currentStep.description}
          </p>

          {currentStep.tip && (
            <div className="mt-3.5 px-3 py-2.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-400/20 text-[11.5px] leading-relaxed text-indigo-900 dark:text-indigo-200 flex items-start gap-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300 shrink-0 mt-0.5" />
              <span>{currentStep.tip}</span>
            </div>
          )}

          {/* Indicador de passos clicável */}
          <div className="mt-4 flex items-center justify-center gap-1.5" role="tablist" aria-label="Etapas do tutorial">
            {ONBOARDING_TOUR_STEPS.map((step, idx) => {
              const active = idx === stepIndex;
              const visited = idx < stepIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Ir para etapa ${idx + 1}: ${step.badge}`}
                  onClick={() => {
                    triggerNativeHaptic('light');
                    setStepIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    active
                      ? 'w-6 bg-indigo-600 dark:bg-indigo-400'
                      : visited
                        ? 'w-2 bg-indigo-400/65 dark:bg-indigo-400/50'
                        : 'w-2 bg-zinc-200 dark:bg-white/15 hover:bg-zinc-300 dark:hover:bg-white/30'
                  }`}
                />
              );
            })}
          </div>

          {/* Rodapé de ações */}
          <div className="mt-5 pt-3.5 border-t border-zinc-100 dark:border-white/8 flex items-center justify-between gap-2">
            {isFirst ? (
              <button
                type="button"
                onClick={handleSkip}
                className="px-3 py-2 rounded-full text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                Pular tutorial
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              {isLast && onStartFirstTransaction && (
                <button
                  type="button"
                  onClick={() => {
                    triggerNativeHaptic('medium');
                    onComplete();
                    onStartFirstTransaction();
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-indigo-200 dark:border-indigo-400/30 bg-indigo-50/70 dark:bg-indigo-500/12 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Nova fatura</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/25 transition-all active:scale-95 cursor-pointer"
              >
                {isFirst ? (
                  <>
                    <span>Começar tour</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                ) : isLast ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Concluir</span>
                  </>
                ) : (
                  <>
                    <span>Próximo</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(tourNode, document.body);
}
