import { useState, useEffect, useCallback } from 'react';
import {
  getGuideSlugFromPath,
  getPublicPageFromPath,
  type PublicPageSlug,
} from '../lib/adsense';
import { getGuideBySlug } from '../lib/financialGuides';

const DEFAULT_TITLE = 'Finanças — Finance OS | Controle Financeiro, Guias e Calculadoras';
const DEFAULT_DESC =
  'Finance OS — Organização financeira pessoal direta, transparente e sincronizada com guias práticos e calculadoras financeiras gratuitas.';

const PAGE_META: Record<PublicPageSlug, { title: string; description: string }> = {
  guias: {
    title: 'Guias de Finanças Pessoais | Finance OS',
    description:
      'Guias práticos e gratuitos sobre método 50/30/20, reserva de emergência, faturas parceladas, gastos fixos e juros compostos.',
  },
  calculadoras: {
    title: 'Calculadoras Financeiras Gratuitas | Finance OS',
    description:
      'Simule juros compostos, regra 50/30/20 e reserva de emergência gratuitamente no navegador, sem necessidade de login.',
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

export function usePublicLegalRoute() {
  const [publicPage, setPublicPage] = useState<PublicPageSlug | null>(() =>
    typeof window !== 'undefined' ? getPublicPageFromPath(window.location.pathname) : null
  );
  const [guideSlug, setGuideSlug] = useState<string | null>(() =>
    typeof window !== 'undefined' ? getGuideSlugFromPath(window.location.pathname) : null
  );

  const handleNavigatePublicPage = useCallback(
    (page: PublicPageSlug | null, nextGuideSlug?: string | null) => {
      const resolvedGuideSlug = page === 'guias' ? nextGuideSlug ?? null : null;
      setPublicPage(page);
      setGuideSlug(resolvedGuideSlug);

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

  useEffect(() => {
    const handlePopState = () => {
      setPublicPage(getPublicPageFromPath(window.location.pathname));
      setGuideSlug(getGuideSlugFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Atualiza <title> e <meta name="description"> dinamicamente para SEO e acessibilidade
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let nextTitle = DEFAULT_TITLE;
    let nextDescription = DEFAULT_DESC;

    if (publicPage === 'guias' && guideSlug) {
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
  }, [publicPage, guideSlug]);

  return {
    publicPage,
    guideSlug,
    handleNavigatePublicPage,
  };
}
