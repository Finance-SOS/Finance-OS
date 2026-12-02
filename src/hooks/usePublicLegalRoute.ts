import { useState, useEffect, useCallback } from 'react';
import { getPublicPageFromPath, type PublicPageSlug } from '../lib/adsense';

export function usePublicLegalRoute() {
  const [publicPage, setPublicPage] = useState<PublicPageSlug | null>(() =>
    typeof window !== 'undefined' ? getPublicPageFromPath(window.location.pathname) : null
  );

  const handleNavigatePublicPage = useCallback((page: PublicPageSlug | null) => {
    setPublicPage(page);
    if (typeof window !== 'undefined') {
      const targetPath = page ? `/${page}` : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPublicPage(getPublicPageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  return {
    publicPage,
    handleNavigatePublicPage,
  };
}
