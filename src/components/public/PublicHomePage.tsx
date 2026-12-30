import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  CreditCard,
  HelpCircle,
  Landmark,
  LogIn,
  Moon,
  PieChart,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { APP_INFO } from '../../lib/constants';
import { FINANCIAL_GUIDES } from '../../lib/financialGuides';
import { openCookiePreferencesModal } from '../../lib/consent';
import { ADSENSE_SLOTS, type PublicPageSlug } from '../../lib/adsense';
import { AdSlot } from '../ui/AdSlot';

interface PublicHomePageProps {
  onNavigatePublicPage: (page: PublicPageSlug | null, guideSlug?: string | null) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  isDark?: boolean;
  onToggleDark?: () => void;
}

const PUBLIC_TOOLS = [
  {
    title: 'Calculadora de Juros Compostos',
    desc: 'Simule aportes mensais, taxa anual e horizonte de anos para visualizar o crescimento do seu patrimônio.',
    icon: TrendingUp,
  },
  {
    title: 'Distribuidor Regra 50/30/20',
    desc: 'Divida sua renda líquida mensal entre necessidades essenciais, estilo de vida e metas de poupança.',
    icon: PieChart,
  },
  {
    title: 'Simulador de Reserva de Emergência',
    desc: 'Descubra quantos meses de custo essencial guardar conforme seu perfil (CLT, servidor ou autônomo).',
    icon: ShieldCheck,
  },
  {
    title: 'À Vista vs. Parcelado',
    desc: 'Compare o desconto no PIX com o rendimento do dinheiro aplicado no CDI para decidir sem achismo.',
    icon: CreditCard,
  },
  {
    title: 'Simulador de Financiamento (Price)',
    desc: 'Calcule a parcela fixa mensal, o total de juros pagos no contrato e o peso do prazo no seu bolso.',
    icon: Landmark,
  },
];

const FAQ_ITEMS = [
  {
    q: 'Preciso criar conta para usar os guias e as calculadoras?',
    a: 'Não. Todos os 12 guias de educação financeira e as 5 calculadoras (Juros Compostos, 50/30/20, Reserva de Emergência, À Vista vs. Parcelado e Tabela Price) são 100% abertos e gratuitos, sem necessidade de cadastro.',
  },
  {
    q: 'O aplicativo Finanças — Finance OS é gratuito?',
    a: 'Sim. Você pode criar sua conta gratuitamente para controlar faturas parceladas, receitas, tetos de gastos, metas de economia e sincronizar entre computador e celular (Web/PWA e Android).',
  },
  {
    q: 'Como funciona o controle de faturas parceladas e adiamento?',
    a: 'Ao cadastrar uma compra parcelada (até 240x), o sistema projeta automaticamente cada mês, mostra o valor restante total da dívida, permite quitar parcelas com desconto e adiar faturas não pagas para o mês seguinte.',
  },
  {
    q: 'Meus dados financeiros são compartilhados ou vendidos?',
    a: 'Nunca. Seguimos a LGPD (Lei nº 13.709/2018): senhas protegidas em bcrypt, sessões com revogação global, exportação completa em JSON e exclusão definitiva de conta disponível diretamente nas configurações.',
  },
];

export const PublicHomePage: React.FC<PublicHomePageProps> = ({
  onNavigatePublicPage,
  onOpenAuth,
  isDark,
  onToggleDark,
}) => {
  const featuredGuides = FINANCIAL_GUIDES.slice(0, 6);

  return (
    <div className="min-h-dvh pb-safe bg-(--surface-canvas) text-zinc-900 dark:text-zinc-100 antialiased flex flex-col">
      {/* Sticky Public Navigation */}
      <header className="sticky top-0 z-30 pt-safe bg-(--surface-sidebar)/90 border-b border-(--border-hairline) backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="w-9 h-9 rounded-full bg-indigo-800 dark:bg-white text-white dark:text-indigo-800 flex items-center justify-center shadow-sm shrink-0">
              <Wallet className="w-4.5 h-4.5 stroke-[2.2]" />
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-zinc-900 dark:text-white">
                {APP_INFO.name}
              </span>
              <span className="hidden sm:block text-[9px] font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-300/80">
                FINANCE OS
              </span>
            </div>
          </a>

          <nav aria-label="Navegação pública" className="hidden md:flex items-center gap-1">
            <a
              href="/guias"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePublicPage('guias');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-(--surface-subtle) transition-colors"
            >
              Guias Financeiros ({FINANCIAL_GUIDES.length})
            </a>
            <a
              href="/calculadoras"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePublicPage('calculadoras');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-(--surface-subtle) transition-colors"
            >
              Calculadoras Gratuitas
            </a>
            <a
              href="/sobre"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePublicPage('sobre');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-(--surface-subtle) transition-colors"
            >
              Sobre
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {onToggleDark && (
              <button
                type="button"
                onClick={onToggleDark}
                aria-label={isDark ? 'Tema claro' : 'Tema escuro'}
                className="w-9 h-9 rounded-xl flex items-center justify-center bg-(--surface-subtle) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            <a
              href="/login"
              onClick={(e) => {
                e.preventDefault();
                onOpenAuth('login');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) hover:border-(--border-strong) text-zinc-800 dark:text-zinc-100 text-xs font-semibold transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Entrar</span>
            </a>
            <a
              href="/cadastro"
              onClick={(e) => {
                e.preventDefault();
                onOpenAuth('register');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors shadow-xs"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Criar conta grátis</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="velora-hero-backdrop absolute inset-0 pointer-events-none"
        />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-white">
          <div className="max-w-3xl space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/14 border border-white/20 text-[11px] font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              Educação Financeira, Calculadoras Gratuitas & Controle Pessoal
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12]">
              Organize seu dinheiro com clareza, sem planilhas complicadas.
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl">
              O <strong>Finance OS</strong> reúne guias práticos de finanças pessoais, 5 calculadoras financeiras abertas sem login e um painel completo para acompanhar faturas parceladas, receitas, tetos de gastos e metas de economia em tempo real.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="/cadastro"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAuth('register');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-indigo-900 hover:bg-indigo-50 text-xs sm:text-sm font-semibold shadow-sm transition-colors"
              >
                <span>Criar conta gratuita</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/calculadoras"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePublicPage('calculadoras');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/14 hover:bg-white/22 border border-white/25 text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <Calculator className="w-4 h-4" />
                <span>Usar Calculadoras</span>
              </a>
              <a
                href="/guias"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePublicPage('guias');
                }}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-transparent hover:bg-white/10 text-white/95 text-xs sm:text-sm font-semibold transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Ler {FINANCIAL_GUIDES.length} Guias</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
        {/* Section 1: 5 Free Public Calculators */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Ferramentas Abertas (Sem Cadastro)
              </span>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                Calculadoras Financeiras Gratuitas
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
                Simule cenários reais em segundos direto no navegador — seus números não são enviados para nenhum servidor.
              </p>
            </div>
            <a
              href="/calculadoras"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePublicPage('calculadoras');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
            >
              <span>Abrir todas as calculadoras</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {PUBLIC_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <a
                  key={tool.title}
                  href="/calculadoras"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePublicPage('calculadoras');
                  }}
                  className="velora-card p-5 flex flex-col justify-between gap-4 hover:border-indigo-500/45 transition-colors group"
                >
                  <div className="space-y-2.5">
                    <span className="w-9 h-9 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                      <Icon className="w-4.5 h-4.5" />
                    </span>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                      {tool.title}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {tool.desc}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    Simular agora <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </a>
              );
            })}
          </div>
        </section>

        {/* Section 2: Featured Guides */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Biblioteca Editorial
              </span>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                Guias Práticos de Educação Financeira
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
                Artigos objetivos com exemplos em reais, comparativos e checklists aplicáveis no dia a dia.
              </p>
            </div>
            <a
              href="/guias"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePublicPage('guias');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
            >
              <span>Ver todos os {FINANCIAL_GUIDES.length} guias</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredGuides.map((guide) => (
              <a
                key={guide.slug}
                href={`/guias/${guide.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePublicPage('guias', guide.slug);
                }}
                className="velora-card p-5 flex flex-col justify-between gap-4 hover:border-indigo-500/45 transition-colors group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {guide.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                      <Clock className="w-3 h-3" />
                      {guide.readTimeMinutes} min
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 leading-snug">
                    {guide.title}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                    {guide.summary}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  Ler guia completo <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Section 3: What you get inside the app */}
        <section className="velora-card p-6 sm:p-8 space-y-6">
          <div className="max-w-2xl space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Aplicativo Web & Android
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
              Tudo o que você precisa para dominar seu orçamento mensal
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Crie uma conta gratuita em segundos (com e-mail ou Google) e sincronize seus dados em tempo real.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                title: 'Faturas Fixas, Avulsas e Parceladas',
                body: 'Projete parcelas automaticamente, visualize o valor restante total de cada compra, adiante quitações com desconto e controle vencimentos em atraso.',
              },
              {
                title: 'Caixa Real, Tetos & Metas',
                body: 'Defina tetos de gasto por categoria, acompanhe alertas de vencimento, escolha entre Caixa automático ou manual fixo e monte metas visuais de economia.',
              },
              {
                title: 'Privacidade LGPD & Backup JSON',
                body: 'Seus registros ficam protegidos com criptografia, modo privacidade para ocultar valores em público, exportação completa em JSON/CSV e exclusão definitiva.',
              },
            ].map((pillar) => (
              <div
                key={pillar.title}
                className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline) space-y-2"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{pillar.title}</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: FAQ */}
        <section className="space-y-5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <HelpCircle className="w-3.5 h-3.5" />
              Dúvidas Frequentes
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
              Perguntas Frequentes sobre o Finance OS
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQ_ITEMS.map((item) => (
              <div
                key={item.q}
                className="velora-card p-5 space-y-2"
              >
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {item.q}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        <AdSlot slot={ADSENSE_SLOTS.publicPage} />
      </main>

      {/* Public Footer */}
      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 border-t border-(--border-hairline) flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
        <span>
          {APP_INFO.name} • Finance OS v{APP_INFO.version}
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href="/guias"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePublicPage('guias');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Guias
          </a>
          <a
            href="/calculadoras"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePublicPage('calculadoras');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Calculadoras
          </a>
          <a
            href="/sobre"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePublicPage('sobre');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Sobre
          </a>
          <a
            href="/privacidade"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePublicPage('privacidade');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Privacidade
          </a>
          <a
            href="/cookies"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePublicPage('cookies');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Cookies
          </a>
          <a
            href="/termos"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePublicPage('termos');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Termos de Uso
          </a>
          <button
            type="button"
            onClick={openCookiePreferencesModal}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            Preferências de Cookies
          </button>
        </div>
      </footer>
    </div>
  );
};
