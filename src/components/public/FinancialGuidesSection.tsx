import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  FINANCIAL_GUIDES,
  getGuideBySlug,
  type FinancialGuide,
} from '../../lib/financialGuides';
import type { PublicPageSlug } from '../../lib/adsense';

interface FinancialGuidesSectionProps {
  activeGuideSlug: string | null;
  onSelectGuide: (slug: string | null) => void;
  onNavigate: (page: PublicPageSlug | null) => void;
}

const CATEGORIES: Array<'Todos' | FinancialGuide['category']> = [
  'Todos',
  'Orçamento',
  'Reserva',
  'Cartão & Faturas',
  'Investimentos',
  'Metas',
];

export const FinancialGuidesSection: React.FC<FinancialGuidesSectionProps> = ({
  activeGuideSlug,
  onSelectGuide,
  onNavigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Todos' | FinancialGuide['category']>('Todos');
  const activeGuide = getGuideBySlug(activeGuideSlug);

  if (activeGuide) {
    const related = FINANCIAL_GUIDES.filter((g) => g.slug !== activeGuide.slug).slice(0, 3);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-200/70 dark:border-[#242730]">
          <a
            href="/guias"
            onClick={(e) => {
              e.preventDefault();
              onSelectGuide(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Todos os Guias Financeiros
          </a>

          <div className="flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="px-2.5 py-0.5 rounded-full bg-(--surface-subtle) border border-(--border-hairline) font-semibold text-zinc-700 dark:text-zinc-300">
              {activeGuide.category}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {activeGuide.readTimeMinutes} min de leitura
            </span>
          </div>
        </div>

        <header className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white leading-snug">
            {activeGuide.title}
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {activeGuide.summary}
          </p>
        </header>

        <div className="space-y-7 pt-2">
          {activeGuide.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {section.heading}
              </h2>
              {section.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed"
                >
                  {p}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="list-disc pl-5 space-y-2 text-sm text-zinc-600 dark:text-zinc-300">
                  {section.bullets.map((bullet, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}
              {section.callout && (
                <div className="p-4 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-xs sm:text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed">
                  <strong className="text-indigo-600 dark:text-indigo-300">Na prática: </strong>
                  {section.callout}
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Resumo prático */}
        <section className="p-5 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline) space-y-3">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            Pontos principais para aplicar hoje
          </h2>
          <ul className="space-y-2">
            {activeGuide.keyTakeaways.map((point, idx) => (
              <li
                key={idx}
                className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 flex items-start gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* CTA para Calculadoras ou App */}
        <div className="p-5 rounded-2xl border border-(--border-hairline) bg-(--surface-subtle) flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Coloque este guia em números agora
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Use nossas calculadoras gratuitas de juros compostos, regra 50/30/20 e reserva de emergência — sem precisar criar conta.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/calculadoras"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('calculadoras');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
            >
              <Calculator className="w-3.5 h-3.5" />
              Abrir Calculadoras
            </a>
            <button
              type="button"
              onClick={() => onNavigate(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-(--border-hairline) bg-(--surface-card) text-zinc-700 dark:text-zinc-200 hover:border-indigo-500/40 text-xs font-semibold transition-colors cursor-pointer"
            >
              Acessar Finanças
            </button>
          </div>
        </div>

        {/* Artigos relacionados */}
        <section className="pt-4 border-t border-zinc-200/70 dark:border-[#242730] space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Continue lendo
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {related.map((item) => (
              <a
                key={item.slug}
                href={`/guias/${item.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectGuide(item.slug);
                }}
                className="p-4 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) hover:border-indigo-500/40 transition-colors flex flex-col justify-between gap-2 group"
              >
                <div className="space-y-1.5">
                  <span className="text-[10.5px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {item.category}
                  </span>
                  <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 leading-snug">
                    {item.title}
                  </h4>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Ler guia <ArrowRight className="w-3 h-3" />
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const visibleGuides =
    selectedCategory === 'Todos'
      ? FINANCIAL_GUIDES
      : FINANCIAL_GUIDES.filter((g) => g.category === selectedCategory);

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200/70 dark:border-[#242730] pb-5 space-y-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          <BookOpen className="w-3.5 h-3.5" />
          Educação Financeira Gratuita
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Guias Práticos de Finanças Pessoais
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
          Conteúdo direto ao ponto para organizar faturas parceladas, montar sua reserva de emergência, aplicar o método 50/30/20 e tomar decisões financeiras mais seguras no dia a dia.
        </p>
      </div>

      {/* Filtros de categoria */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border-(--border-hairline) hover:border-indigo-500/40'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Grade de Guias */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleGuides.map((guide) => (
          <a
            key={guide.slug}
            href={`/guias/${guide.slug}`}
            onClick={(e) => {
              e.preventDefault();
              onSelectGuide(guide.slug);
            }}
            className="p-5 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline) hover:border-indigo-500/45 transition-all flex flex-col justify-between gap-4 group"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  {guide.category}
                </span>
                <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                  <Clock className="w-3 h-3" />
                  {guide.readTimeMinutes} min
                </span>
              </div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 leading-snug">
                {guide.title}
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {guide.summary}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Ler guia completo
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </a>
        ))}
      </div>

      {/* Banner de acesso às calculadoras */}
      <div className="p-5 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline) flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Ferramentas Abertas
          </p>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Quer simular seus próprios números?
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Experimente gratuitamente nossas calculadoras de Juros Compostos, Divisão 50/30/20 e Reserva de Emergência.
          </p>
        </div>
        <a
          href="/calculadoras"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('calculadoras');
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors shrink-0"
        >
          <Calculator className="w-3.5 h-3.5" />
          Ir para Calculadoras
        </a>
      </div>
    </div>
  );
};
