import { useState, useEffect, useCallback } from 'react';
import {
  getGuideSlugFromPath,
  getPublicPageFromPath,
  type PublicPageSlug,
} from '../lib/adsense';
import { getGuideBySlug } from '../lib/financialGuides';

export type AuthRouteMode = 'login' | 'register' | null;

export function getAuthRouteFromPath(pathname: string): AuthRouteMode {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/login' || clean === '/entrar') return 'login';
  if (clean === '/cadastro' || clean === '/register') return 'register';
  return null;
}

const DEFAULT_TITLE = 'Finanças — Finance OS | Guias, Calculadoras e Controle Financeiro';
const DEFAULT_DESC =
  'Finance OS — Educação financeira gratuita, 5 calculadoras abertas sem login e painel completo para controlar faturas parceladas, receitas e metas.';

const PAGE_META: Record<PublicPageSlug, { title: string; description: string }> = {
  guias: {
    title: 'Guias de Finanças Pessoais | Finance OS',
    description:
      '12 guias práticos e gratuitos sobre método 50/30/20, reserva de emergência, faturas parceladas, Tesouro Selic vs. CDB, quitação de dívidas e juros compostos.',
  },
  calculadoras: {
    title: 'Calculadoras Financeiras Gratuitas | Finance OS',
    description:
      '5 calculadoras financeiras gratuitas sem login: Juros Compostos, Regra 50/30/20, Reserva de Emergência, À Vista vs. Parcelado e Financiamento Tabela Price.',
  },
  sobre: {
    title: 'Sobre o Finance OS | Finanças Pessoais',
    description:
      'Conheça a arquitetura, transparência e recursos gratuitos do Finance OS para controle financeiro pessoal.',
  },
  privacidade: {
    title: 'Política de Privacidade (LGPD) | Finance OS',
    description:
      'Saiba como o Finance OS protege seus dados pessoais em conformidade com a LGPD (Lei nº 13.709/2018).',
  },
  cookies: {
    title: 'Política de Cookies | Finance OS',
    description:
      'Entenda quais cookies essenciais, de análise e de publicidade são utilizados no Finance OS e como gerenciar seu consentimento.',
  },
  termos: {
    title: 'Termos de Uso | Finance OS',
    description:
      'Leia os Termos de Uso e condições de utilização da plataforma gratuita Finance OS.',
  },
};

export function usePublicLegalRoute(options: { isAuthenticated?: boolean } = {}) {
  const isAuthenticated = Boolean(options.isAuthenticated);
  const [publicPage, setPublicPage] = useState<PublicPageSlug | null>(() =>
    typeof window !== 'undefined' ? getPublicPageFromPath(window.location.pathname) : null
  );
  const [guideSlug, setGuideSlug] = useState<string | null>(() =>
    typeof window !== 'undefined' ? getGuideSlugFromPath(window.location.pathname) : null
  );
  const [authRouteMode, setAuthRouteMode] = useState<AuthRouteMode>(() =>
    typeof window !== 'undefined' ? getAuthRouteFromPath(window.location.pathname) : null
  );

  // Ao autenticar (ou recarregar já logado em /login ou /cadastro), limpa a rota de auth e volta para /
  useEffect(() => {
    if (!isAuthenticated) return;
    if (authRouteMode !== null) {
      setAuthRouteMode(null);
    }
    if (typeof window !== 'undefined' && getAuthRouteFromPath(window.location.pathname)) {
      window.history.replaceState({}, '', '/');
    }
  }, [isAuthenticated, authRouteMode]);

  const handleNavigatePublicPage = useCallback(
    (page: PublicPageSlug | null, nextGuideSlug?: string | null) => {
      const resolvedGuideSlug = page === 'guias' ? nextGuideSlug ?? null : null;
      setPublicPage(page);
      setGuideSlug(resolvedGuideSlug);
      setAuthRouteMode(null);

      if (typeof window !== 'undefined') {
        const targetPath = !page
          ? '/'
          : page === 'guias' && resolvedGuideSlug
            ? `/guias/${resolvedGuideSlug}`
            : `/${page}`;
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const handleOpenAuth = useCallback((mode: 'login' | 'register' = 'login') => {
    setPublicPage(null);
    setGuideSlug(null);
    setAuthRouteMode(mode);
    if (typeof window !== 'undefined') {
      const targetPath = mode === 'register' ? '/cadastro' : '/login';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPublicPage(getPublicPageFromPath(window.location.pathname));
      setGuideSlug(getGuideSlugFromPath(window.location.pathname));
      setAuthRouteMode(getAuthRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Atualiza <title> e <meta name="description"> dinamicamente para SEO e acessibilidade
  useEffect(() => {
    if (typeof document === 'undefined') return;
    // Quando autenticado fora de páginas públicas, o título por aba é controlado pelo AuthenticatedShell
    if (isAuthenticated && !publicPage) return;

    let nextTitle = DEFAULT_TITLE;
    let nextDescription = DEFAULT_DESC;

    if (!isAuthenticated && authRouteMode === 'login') {
      nextTitle = 'Entrar na sua conta | Finance OS';
      nextDescription = 'Acesse seu painel financeiro sincronizado do Finance OS.';
    } else if (!isAuthenticated && authRouteMode === 'register') {
      nextTitle = 'Criar conta gratuita | Finance OS';
      nextDescription = 'Crie sua conta gratuita no Finance OS para organizar faturas, receitas e metas.';
    } else if (publicPage === 'guias' && guideSlug) {
      const guide = getGuideBySlug(guideSlug);
      if (guide) {
        nextTitle = `${guide.title} | Finance OS`;
        nextDescription = guide.summary;
      } else {
        nextTitle = PAGE_META.guias.title;
        nextDescription = PAGE_META.guias.description;
      }
    } else if (publicPage) {
      nextTitle = PAGE_META[publicPage].title;
      nextDescription = PAGE_META[publicPage].description;
    }

    document.title = nextTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', nextDescription);
    }
  }, [isAuthenticated, publicPage, guideSlug, authRouteMode]);

  return {
    publicPage,
    guideSlug,
    authRouteMode,
    handleNavigatePublicPage,
    handleOpenAuth,
  };
}
