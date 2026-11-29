import React from 'react';
import { ArrowLeft, ShieldCheck, FileText, Info, WalletIcon, Sun, Moon } from 'lucide-react';
import { APP_INFO } from '../lib/constants';
import { ADSENSE_SLOTS, getPublicPageFromPath, type PublicPageSlug } from '../lib/adsense';
import { AdSlot } from './ui/AdSlot';

export { getPublicPageFromPath, type PublicPageSlug };

interface PublicLegalPageProps {
  page: PublicPageSlug;
  onNavigate: (page: PublicPageSlug | null) => void;
  isDark?: boolean;
  onToggleDark?: () => void;
}

export const PublicLegalPage: React.FC<PublicLegalPageProps> = ({
  page,
  onNavigate,
  isDark,
  onToggleDark,
}) => {
  const navItems: Array<{ id: PublicPageSlug; label: string; icon: React.ElementType }> = [
    { id: 'sobre', label: 'Sobre', icon: Info },
    { id: 'privacidade', label: 'Privacidade', icon: ShieldCheck },
    { id: 'termos', label: 'Termos de Uso', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-(--surface-canvas) text-zinc-900 dark:text-zinc-100 antialiased flex flex-col">
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0e1015]/95 border-b border-zinc-200/90 dark:border-[#22252e] backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate(null)}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-600 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center shadow-xs">
              <WalletIcon className="w-4 h-4 stroke-[2.2]" />
            </div>
            <span className="text-sm font-semibold tracking-tight">{APP_INFO.name}</span>
          </button>

          <div className="flex items-center gap-2">
            <nav className="hidden sm:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-50 dark:bg-[#1c1f27] text-indigo-700 dark:text-white border border-indigo-200/70 dark:border-transparent'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#171a21]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {onToggleDark && (
              <button
                type="button"
                onClick={onToggleDark}
                aria-label={isDark ? 'Tema claro' : 'Tema escuro'}
                className="w-8.5 h-8.5 rounded-lg flex items-center justify-center bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2a2d37] text-indigo-600 dark:text-amber-400 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao app</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="sm:hidden flex items-center gap-1.5 mb-5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0 ${
                page === item.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <article className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 sm:p-10 shadow-sm space-y-6 leading-relaxed">
          {page === 'privacidade' && (
            <>
              <div className="border-b border-zinc-200/70 dark:border-[#242730] pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Transparência & LGPD
                </span>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
                  Política de Privacidade
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Última atualização: {APP_INFO.releaseDate} • Versão {APP_INFO.version}
                </p>
              </div>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">1. Coleta e uso de dados</h2>
                <p>
                  O <strong>{APP_INFO.name}</strong> coleta apenas as informações necessárias para o funcionamento da sua conta:
                  endereço de e-mail, senha criptografada (hash irreversível com bcrypt), nome de exibição opcional e os registros
                  financeiros que você decide cadastrar (faturas, receitas, categorias, contas, orçamentos, compras futuras, metas e notas).
                </p>
                <p>
                  Cada conta possui isolamento completo no banco de dados vinculado ao seu identificador exclusivo. Não vendemos nem
                  compartilhamos seus dados financeiros pessoais com terceiros.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">2. Cookies, armazenamento local e Google AdSense</h2>
                <p>
                  Utilizamos armazenamento local do navegador (<code>localStorage</code>) para manter sua sessão autenticada, preferências
                  visuais (tema claro/escuro, cor de acento e moeda) e cache offline de desempenho.
                </p>
                <p>
                  Para manter a plataforma gratuita, podemos exibir anúncios fornecidos por parceiros como o <strong>Google AdSense</strong>.
                  O Google e fornecedores terceirizados utilizam cookies para veicular anúncios com base nas suas visitas anteriores a este ou
                  a outros sites na internet.
                </p>
                <p>
                  Você pode desativar a publicidade personalizada a qualquer momento acessando as{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 underline font-medium"
                  >
                    Configurações de anúncios do Google
                  </a>{' '}
                  ou visitar{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 underline font-medium"
                  >
                    aboutads.info
                  </a>{' '}
                  para gerenciar cookies de publicidade de terceiros.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">3. Segurança e direitos do titular (LGPD)</h2>
                <p>
                  Adotamos criptografia em trânsito (HTTPS/TLS), senhas protegidas com bcrypt, tokens JWT assinados e cabeçalhos de segurança.
                  Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode exportar todos os seus dados em JSON
                  diretamente na aba <strong>Configurações → Backup & Restauração</strong>, corrigir qualquer registro ou solicitar a exclusão
                  da sua conta.
                </p>
              </section>
            </>
          )}

          {page === 'termos' && (
            <>
              <div className="border-b border-zinc-200/70 dark:border-[#242730] pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Condições Gerais
                </span>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
                  Termos de Uso
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Última atualização: {APP_INFO.releaseDate} • Versão {APP_INFO.version}
                </p>
              </div>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">1. Finalidade da plataforma</h2>
                <p>
                  O <strong>{APP_INFO.name}</strong> é uma ferramenta de organização financeira pessoal voltada para controle de despesas,
                  receitas, simulação de compras parceladas e metas de economia. A plataforma não presta consultoria financeira, contábil
                  ou de investimentos.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">2. Responsabilidade sobre a conta</h2>
                <p>
                  Você é responsável por manter a confidencialidade da sua senha e pela precisão dos dados inseridos. Recomendamos utilizar
                  uma senha forte e realizar backups periódicos em JSON quando julgar necessário.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">3. Uso aceitável e disponibilidade</h2>
                <p>
                  É proibido utilizar o serviço para atividades ilícitas, tentativas de automação abusiva, engenharia reversa ou violação de
                  limites de requisições. O serviço é oferecido gratuitamente na modalidade "como está", podendo passar por atualizações e
                  melhorias contínuas.
                </p>
              </section>
            </>
          )}

          {page === 'sobre' && (
            <>
              <div className="border-b border-zinc-200/70 dark:border-[#242730] pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Conheça a Plataforma
                </span>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
                  Sobre o {APP_INFO.name}
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Organização financeira pessoal gratuita, rápida e sincronizada em nuvem.
                </p>
              </div>

              <section className="space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                <p>
                  O <strong>{APP_INFO.name}</strong> nasceu para substituir planilhas complexas por uma experiência moderna, intuitiva e
                  acessível em qualquer dispositivo — desktop ou celular (PWA).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730]">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Faturas & Receitas</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Controle gastos à vista, fixos e parcelados até 240x, separados das suas entradas e com projeção automática.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730]">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Simulador de Compras</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Veja o impacto de novas compras parceladas nos próximos 6 ou 12 meses antes de fechar negócio.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730]">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Metas de Economia</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Desafios prontos (52 semanas, 100 envelopes, reserva de emergência) ou tabelas personalizadas em centavos.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730]">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Privacidade & Personalização</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Tema claro/escuro, paleta livre de cores, modo privacidade em 1 clique e sincronização automática na nuvem.
                    </p>
                  </div>
                </div>
              </section>
            </>
          )}
        </article>

        <AdSlot slot={ADSENSE_SLOTS.publicPage} className="mt-6" />
      </main>

      <footer className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 border-t border-zinc-200/80 dark:border-[#20232b] flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <span>{APP_INFO.name} • v{APP_INFO.version}</span>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => onNavigate('sobre')} className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer">
            Sobre
          </button>
          <button type="button" onClick={() => onNavigate('privacidade')} className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer">
            Privacidade
          </button>
          <button type="button" onClick={() => onNavigate('termos')} className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer">
            Termos de Uso
          </button>
        </div>
      </footer>
    </div>
  );
};
