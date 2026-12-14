import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X, Check } from 'lucide-react';
import {
  OPEN_CONSENT_MODAL_EVENT,
  useCookieConsent,
} from '../../lib/consent';
import { isAdSenseEnabled, type PublicPageSlug } from '../../lib/adsense';
import { isClarityEnabled } from '../../lib/clarity';

interface CookieConsentBannerProps {
  onOpenPublicPage?: (page: PublicPageSlug) => void;
}

/**
 * Banner e Modal de Gestão de Consentimento de Cookies e Privacidade (LGPD Art. 7º, I e Art. 8º).
 * - Sem dark patterns: botões simétricos para rejeitar não essenciais, personalizar ou aceitar.
 * - Cookies de publicidade (Google AdSense) só são ativados mediante opt-in explícito.
 */
export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  onOpenPublicPage,
}) => {
  const { consent, updateConsent, acceptAll, rejectNonEssential } = useCookieConsent();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draftPreferences, setDraftPreferences] = useState(consent.preferences);
  const [draftAnalytics, setDraftAnalytics] = useState(consent.analytics);
  const [draftAds, setDraftAds] = useState(consent.ads);

  useEffect(() => {
    setDraftPreferences(consent.preferences);
    setDraftAnalytics(consent.analytics);
    setDraftAds(consent.ads);
  }, [consent.preferences, consent.analytics, consent.ads]);

  useEffect(() => {
    const handleOpen = () => {
      setDraftPreferences(consent.preferences);
      setDraftAnalytics(consent.analytics);
      setDraftAds(consent.ads);
      setIsModalOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_MODAL_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_CONSENT_MODAL_EVENT, handleOpen);
  }, [consent.preferences, consent.analytics, consent.ads]);

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  const handleSaveCustom = () => {
    updateConsent({
      preferences: draftPreferences,
      analytics: draftAnalytics,
      ads: draftAds,
    });
    setIsModalOpen(false);
  };

  const adsConfigured = isAdSenseEnabled();
  const clarityConfigured = isClarityEnabled();

  return (
    <>
      {/* Banner compacto inferior exibido apenas até o usuário registrar sua escolha */}
      {!consent.decided && !isModalOpen && (
        <div
          role="region"
          aria-label="Aviso de cookies e privacidade"
          className="print:hidden fixed bottom-20 lg:bottom-4 left-4 right-4 z-50 max-w-3xl mx-auto"
        >
          <div className="bg-white/95 dark:bg-[#13151a]/95 backdrop-blur-md border border-zinc-200 dark:border-[#2a2d37] rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                <Cookie className="w-4.5 h-4.5" />
              </div>
              <div className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                  Sua privacidade & cookies (LGPD)
                </p>
                <p className="mt-0.5">
                  Usamos armazenamento local essencial para segurança e sessão.{' '}
                  {clarityConfigured && adsConfigured
                    ? 'Cookies opcionais de análise (Microsoft Clarity) e publicidade (Google AdSense) só são ativados com seu consentimento explícito.'
                    : clarityConfigured
                      ? 'Cookies opcionais de análise de usabilidade (Microsoft Clarity) só são ativados com seu consentimento explícito.'
                      : adsConfigured
                        ? 'Cookies de publicidade (Google AdSense) só são ativados com seu consentimento explícito.'
                        : 'Você pode personalizar ou revisar suas preferências a qualquer momento.'}{' '}
                  Consulte nossa{' '}
                  <button
                    type="button"
                    onClick={() => onOpenPublicPage?.('cookies')}
                    className="font-semibold text-indigo-600 dark:text-indigo-400 underline cursor-pointer"
                  >
                    Política de Cookies
                  </button>{' '}
                  e{' '}
                  <button
                    type="button"
                    onClick={() => onOpenPublicPage?.('privacidade')}
                    className="font-semibold text-indigo-600 dark:text-indigo-400 underline cursor-pointer"
                  >
                    Privacidade
                  </button>
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={rejectNonEssential}
                className="flex-1 sm:flex-none px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-[#1c2028] hover:bg-zinc-200/80 dark:hover:bg-[#252a36] text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-[#2f333e] transition-colors cursor-pointer"
              >
                Somente essenciais
              </button>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#181b21] hover:bg-zinc-50 dark:hover:bg-[#222632] text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-[#2f333e] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Personalizar</span>
              </button>
              <button
                type="button"
                onClick={acceptAll}
                className="flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 transition-colors cursor-pointer"
              >
                Aceitar todos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Preferências Granulares */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-200/70 dark:border-[#242730]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h2 id="cookie-modal-title" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Central de Preferências de Cookies (LGPD)
                  </h2>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Escolha quais categorias de cookies e armazenamento local deseja permitir.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fechar preferências de cookies"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Essenciais */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      1. Estritamente Essenciais
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                      Sempre ativo
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                    Necessários para autenticação segura (sessão JWT), proteção contra inatividade e funcionamento básico do aplicativo.
                  </p>
                </div>
              </div>

              {/* Preferências */}
              <label className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    2. Preferências & Desempenho Local
                  </span>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                    Memoriza tema claro/escuro, cor de acento, moeda e cache local para carregamento instantâneo e uso offline (PWA).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draftPreferences}
                  onChange={(e) => setDraftPreferences(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                />
              </label>

              {/* Análise de Uso (Microsoft Clarity) */}
              <label className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      3. Análise de Uso (Microsoft Clarity)
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                      Opcional
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                    Ativa cookies de análise de navegação do Microsoft Clarity (mapas de calor e métricas agregadas, sem dados sensíveis). Quando desativado, o Clarity opera sem cookies de rastreamento (Consent Mode V2).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draftAnalytics}
                  onChange={(e) => setDraftAnalytics(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                />
              </label>

              {/* Publicidade */}
              <label className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      4. Publicidade (Google AdSense)
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                      Opcional
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                    Permite exibir anúncios rotulados para manter a ferramenta gratuita. Quando desativado, nenhum script ou cookie de publicidade é carregado.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draftAds}
                  onChange={(e) => setDraftAds(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                />
              </label>
            </div>

            {consent.updatedAt && (
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Último registro de consentimento: {new Date(consent.updatedAt).toLocaleString('pt-BR')} (Versão {consent.version})
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-200/70 dark:border-[#242730]">
              <button
                type="button"
                onClick={() => {
                  rejectNonEssential();
                  setIsModalOpen(false);
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-[#1c2028] text-zinc-700 dark:text-zinc-200 cursor-pointer"
              >
                Rejeitar opcionais
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveCustom}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Salvar preferências</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
