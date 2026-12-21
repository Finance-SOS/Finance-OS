import { useEffect, useRef, useState } from 'react';
import { animate, type JSAnimation } from 'animejs';
import {
  CheckCircle2,
  Landmark,
  Bell,
  TrendingUp,
  BookOpen,
  Calculator,
} from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import {
  useAnimatedNumber,
  useProgressBarsReveal,
  useSparkBarsReveal,
  useStaggerReveal,
} from '../../hooks/useAnime';
import { prefersReducedMotion } from '../../lib/animeEffects';
import { MaskedTextReveal } from '../ui/MaskedTextReveal';
import type { AuthMode } from './authConstants';
import type { PublicPageSlug } from '../../lib/adsense';

const PREVIEW_SPARK_BARS = [36, 44, 52, 48, 62, 58, 72, 68, 82, 92, 98];

const WORKFLOW_STEPS = [
  {
    code: '01',
    title: 'Sincronize',
    detail: 'Web + Android em tempo real com cache seguro e LGPD.',
  },
  {
    code: '02',
    title: 'Monitore',
    detail: 'Caixa vivo, metas, parcelas restantes e alertas de teto.',
  },
  {
    code: '03',
    title: 'Automatize',
    detail: 'Baixa automática, adiamento inteligente e assistente local.',
  },
] as const;

const SHOWCASE_COPY_BY_MODE: Record<
  AuthMode,
  { badge: string; headline: string; description: string; previewBalance: number; previewPct: number }
> = {
  login: {
    badge: 'Painel Finance OS',
    headline: 'Seu caixa, faturas e metas em total clareza.',
    description:
      'Acompanhe receitas no vencimento, quite compras parceladas com desconto e receba alertas antes de cada vencimento.',
    previewBalance: 6840,
    previewPct: 86,
  },
  register: {
    badge: 'Comece gratuitamente',
    headline: 'Organize todo o seu mês em poucos minutos.',
    description:
      'Crie categorias personalizadas, acompanhe limites de orçamento, simule compras futuras e sincronize web + Android.',
    previewBalance: 9420,
    previewPct: 92,
  },
  forgot: {
    badge: 'Acesso protegido',
    headline: 'Recupere seu acesso com segurança em instantes.',
    description:
      'Enviamos um código temporário de 6 dígitos para o seu e-mail cadastrado, mantendo seus dados financeiros protegidos.',
    previewBalance: 6840,
    previewPct: 86,
  },
  reset: {
    badge: 'Nova credencial',
    headline: 'Defina uma senha forte e volte ao seu painel.',
    description:
      'Sua sessão é criptografada de ponta a ponta e sincronizada automaticamente assim que a nova senha for salva.',
    previewBalance: 6840,
    previewPct: 86,
  },
};

interface AuthBrandPanelProps {
  mode?: AuthMode;
  onOpenPublicPage?: (page: PublicPageSlug) => void;
}

export function AuthBrandPanel({ mode = 'login', onOpenPublicPage }: AuthBrandPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const orbTopRef = useRef<HTMLDivElement>(null);
  const orbBottomRef = useRef<HTMLDivElement>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const copy = SHOWCASE_COPY_BY_MODE[mode];

  const previewBalance = useAnimatedNumber(copy.previewBalance, { duration: 750 });
  const previewPaidPct = useAnimatedNumber(copy.previewPct, { duration: 750, decimals: 0 });

  useStaggerReveal(panelRef, '[data-anime-auth-item]', [], {
    delayStep: 90,
    duration: 640,
    translateY: 18,
    blurPx: 8,
  });

  useSparkBarsReveal(panelRef, [mode]);
  useProgressBarsReveal(panelRef, [mode]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const interval = window.setInterval(() => {
      setActiveStepIndex((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 4400);
    return () => {
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!copyRef.current || prefersReducedMotion()) return;
    const anim = animate(copyRef.current, {
      opacity: [0, 1],
      translateY: [8, 0],
      duration: 480,
      ease: 'outQuint',
    });
    return () => {
      anim.cancel();
    };
  }, [mode]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const anims: JSAnimation[] = [];
    if (orbTopRef.current) {
      anims.push(
        animate(orbTopRef.current, {
          translateX: [-12, 16],
          translateY: [-8, 14],
          scale: [1, 1.08],
          duration: 6500,
          alternate: true,
          loop: true,
          ease: 'inOutSine',
        })
      );
    }
    if (orbBottomRef.current) {
      anims.push(
        animate(orbBottomRef.current, {
          translateX: [14, -12],
          translateY: [10, -14],
          scale: [1.05, 0.96],
          duration: 7400,
          alternate: true,
          loop: true,
          ease: 'inOutSine',
        })
      );
    }
    return () => {
      anims.forEach((a) => a.cancel());
    };
  }, []);

  return (
    <div
      ref={panelRef}
      className="flex w-full h-full relative rounded-[22px] overflow-hidden velora-dark-feature text-white p-8 xl:p-9 flex-col justify-between min-h-147.5"
    >
      {/* Squire-style Aurora Beam + Film Grain + Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-16 squire-aurora-beam z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 squire-grain z-0"
      />
      <div
        ref={orbTopRef}
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-300/20 blur-3xl"
      />
      <div
        ref={orbBottomRef}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl"
      />

      {/* Top Live Pill + Headline */}
      <div data-anime-auth-item ref={copyRef} className="relative z-10 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 backdrop-blur-md text-[11px] font-medium text-white/90">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse" />
          <span>Ao vivo</span>
          <span className="text-white/40">•</span>
          <span>{copy.badge}</span>
        </div>

        <div>
          <MaskedTextReveal
            text={copy.headline}
            as="h2"
            className="text-[26px] xl:text-[30px] font-normal tracking-tight leading-[1.15] text-white"
            accentLastWordClassName="text-emerald-300"
            delayStep={45}
            duration={580}
          />
          <p className="text-xs xl:text-[13px] text-white/75 mt-2.5 leading-relaxed max-w-md">
            {copy.description}
          </p>
        </div>
      </div>

      {/* Center Frosted Glass Bento Preview */}
      <div className="relative z-10 my-6 space-y-3">
        {/* Glass Card 1: Caixa Atual + Sparkline */}
        <div
          data-anime-auth-item
          className="rounded-2xl bg-white/11 border border-white/18 backdrop-blur-md p-4 shadow-lg shadow-black/15"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                <Landmark className="w-4 h-4 text-emerald-200" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-white/75 leading-none">Caixa atual</p>
                <p className="text-[10px] text-white/50 mt-1">Saldo real acumulado</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-100 text-[10.5px] font-semibold font-mono-numbers">
              <TrendingUp className="w-3 h-3" />
              +24% livre
            </span>
          </div>

          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-2xl font-medium tracking-tight font-mono-numbers text-white">
                {formatCurrency(previewBalance)}
              </p>
              <p className="text-[11px] text-white/65 mt-0.5">
                Receitas vencidas menos faturas pagas
              </p>
            </div>

            <div className="flex items-end gap-0.75 h-9 shrink-0 select-none" aria-hidden="true">
              {PREVIEW_SPARK_BARS.map((h, i) => (
                <span
                  key={i}
                  data-anime-spark-bar
                  className={`w-0.75 rounded-full ${
                    i >= PREVIEW_SPARK_BARS.length - 3 ? 'bg-emerald-300' : 'bg-white/35'
                  }`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Glass Row 2: Two Mini Bento Tiles */}
        <div className="grid grid-cols-2 gap-3">
          <div
            data-anime-auth-item
            className="rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-white/80 font-medium">Quitação do mês</span>
              <span className="font-mono-numbers font-semibold text-indigo-200">
                {Math.round(previewPaidPct)}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
              <div
                data-anime-progress
                className="h-full rounded-full bg-linear-to-r from-indigo-400 to-emerald-300 transition-[width] duration-500"
                style={{ width: `${copy.previewPct}%` }}
              />
            </div>
            <p className="text-[10.5px] text-white/60 flex items-center gap-1.5">
              <CheckCircle2 className="w-3 h-3 text-emerald-300 shrink-0" />
              <span>12 de 14 faturas pagas</span>
            </p>
          </div>

          <div
            data-anime-auth-item
            className="rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-white/80 font-medium">Alertas ativos</span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[9.5px] font-semibold">
                Em dia
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px] text-white/75">
              <span className="w-6 h-6 rounded-lg bg-white/12 flex items-center justify-center shrink-0">
                <Bell className="w-3 h-3 text-indigo-200" />
              </span>
              <span className="leading-snug">Vencimentos & baixa automática</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Active-Focus Depth Blur 3-Step Strip (estilo Squire How It Works) */}
      <div className="relative z-10 space-y-3">
        <div
          data-anime-auth-item
          className="pt-4 border-t border-white/12 grid grid-cols-3 gap-2.5"
        >
          {WORKFLOW_STEPS.map((step, index) => {
            const isActive = index === activeStepIndex;
            return (
              <button
                key={step.code}
                type="button"
                onClick={() => setActiveStepIndex(index)}
                className={`squire-focus-item relative text-left pl-3 pr-2 py-1.5 rounded-xl cursor-pointer ${
                  isActive
                    ? 'bg-white/8 opacity-100'
                    : 'squire-focus-dim hover:bg-white/5'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-white/15 overflow-hidden"
                >
                  {isActive && (
                    <span
                      key={`rail-${activeStepIndex}`}
                      className="block w-full h-full bg-emerald-300 squire-step-rail"
                    />
                  )}
                </span>
                <span className="block text-[10px] font-mono-numbers font-semibold text-emerald-300/90 leading-none">
                  {step.code} • {step.title}
                </span>
                <span className="block text-[10.5px] text-white/75 leading-snug mt-1 line-clamp-2">
                  {step.detail}
                </span>
              </button>
            );
          })}
        </div>

        {/* Acesso direto a Conteúdo Público Gratuito (Guias + Calculadoras) */}
        <div
          data-anime-auth-item
          className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/10 text-[11px]"
        >
          <span className="text-white/65 font-medium">Acesso livre sem conta:</span>
          <div className="flex items-center gap-2">
            <a
              href="/guias"
              onClick={(e) => {
                if (onOpenPublicPage) {
                  e.preventDefault();
                  onOpenPublicPage('guias');
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white/90 font-medium transition-colors"
            >
              <BookOpen className="w-3 h-3 text-emerald-300" />
              <span>Guias Financeiros</span>
            </a>
            <a
              href="/calculadoras"
              onClick={(e) => {
                if (onOpenPublicPage) {
                  e.preventDefault();
                  onOpenPublicPage('calculadoras');
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white/90 font-medium transition-colors"
            >
              <Calculator className="w-3 h-3 text-emerald-300" />
              <span>Calculadoras</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
