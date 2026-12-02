import type { PublicPageSlug } from '../../lib/adsense';
import { openCookiePreferencesModal } from '../../lib/consent';

interface AppFooterProps {
  onNavigatePublicPage: (page: PublicPageSlug | null) => void;
}

export function AppFooter({ onNavigatePublicPage }: AppFooterProps) {
  return (
    <footer className="hidden lg:flex w-full max-w-340 mx-auto px-8 py-5 border-t border-zinc-200/80 dark:border-zinc-800/80 items-center justify-between text-[11px] font-medium text-zinc-400 dark:text-zinc-500 print:hidden relative z-10">
      <div className="flex items-center gap-3">
        <span className="text-zinc-500 dark:text-zinc-400 font-medium">Finanças</span>
        <span>•</span>
        <span>Controle financeiro pessoal</span>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => onNavigatePublicPage('sobre')}
          className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
        >
          Sobre
        </button>
        <button
          type="button"
          onClick={() => onNavigatePublicPage('privacidade')}
          className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
        >
          Privacidade
        </button>
        <button
          type="button"
          onClick={() => onNavigatePublicPage('cookies')}
          className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
        >
          Cookies
        </button>
        <button
          type="button"
          onClick={() => onNavigatePublicPage('termos')}
          className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
        >
          Termos de Uso
        </button>
        <button
          type="button"
          onClick={openCookiePreferencesModal}
          className="hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
        >
          Preferências de Cookies
        </button>
      </div>
    </footer>
  );
}
