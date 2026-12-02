import React from 'react';
import {
  CheckCircle2,
  Landmark,
  ShieldCheck,
  Bell,
  Sparkles,
  TrendingUp,
  Smartphone,
} from 'lucide-react';

const PREVIEW_SPARK_BARS = [36, 44, 52, 48, 62, 58, 72, 68, 82, 92, 98];

export function AuthBrandPanel() {
  return (
    <div className="hidden lg:flex lg:col-span-6 relative rounded-[22px] overflow-hidden velora-dark-feature text-white p-8 xl:p-9 flex-col justify-between min-h-147.5">
      {/* Subtle Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-teal-300/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl"
      />

      {/* Top Live Pill + Headline */}
      <div className="relative z-10 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 backdrop-blur-md text-[11px] font-medium text-white/90">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
          <span>Ao vivo</span>
          <span className="text-white/40">•</span>
          <span>Painel Ocean Teal</span>
        </div>

        <div>
          <h2 className="text-[26px] xl:text-[30px] font-normal tracking-tight leading-[1.15] text-white">
            Seu caixa, faturas e metas em total clareza.
          </h2>
          <p className="text-xs xl:text-[13px] text-white/75 mt-2.5 leading-relaxed max-w-md">
            Acompanhe receitas no vencimento, quite compras parceladas com desconto e receba alertas antes de cada vencimento.
          </p>
        </div>
      </div>

      {/* Center Frosted Glass Bento Preview */}
      <div className="relative z-10 my-6 space-y-3">
        {/* Glass Card 1: Caixa Atual + Sparkline */}
        <div className="rounded-2xl bg-white/11 border border-white/18 backdrop-blur-md p-4 shadow-lg shadow-black/15">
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
                R$ 6.840,00
              </p>
              <p className="text-[11px] text-white/65 mt-0.5">
                Receitas vencidas menos faturas pagas
              </p>
            </div>

            <div className="flex items-end gap-0.75 h-9 shrink-0 select-none" aria-hidden="true">
              {PREVIEW_SPARK_BARS.map((h, i) => (
                <span
                  key={i}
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
          <div className="rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-white/80 font-medium">Quitação do mês</span>
              <span className="font-mono-numbers font-semibold text-teal-200">86%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
              <div className="h-full w-[86%] rounded-full bg-linear-to-r from-teal-400 to-emerald-300" />
            </div>
            <p className="text-[10.5px] text-white/60 flex items-center gap-1.5">
              <CheckCircle2 className="w-3 h-3 text-emerald-300 shrink-0" />
              <span>12 de 14 faturas pagas</span>
            </p>
          </div>

          <div className="rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-white/80 font-medium">Alertas ativos</span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[9.5px] font-semibold">
                Em dia
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px] text-white/75">
              <span className="w-6 h-6 rounded-lg bg-white/12 flex items-center justify-center shrink-0">
                <Bell className="w-3 h-3 text-teal-200" />
              </span>
              <span className="leading-snug">Vencimentos & baixa automática</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 3 Feature Pills */}
      <div className="relative z-10 pt-4 border-t border-white/12 grid grid-cols-3 gap-2 text-[11px] text-white/80">
        <div className="flex items-center gap-1.5 min-w-0">
          <Smartphone className="w-3.5 h-3.5 text-teal-200 shrink-0" />
          <span className="truncate">Desktop ↔ Mobile</span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span className="truncate">Quitação rápida</span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-200 shrink-0" />
          <span className="truncate">Seguro & LGPD</span>
        </div>
      </div>
    </div>
  );
}
