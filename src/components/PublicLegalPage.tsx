import React from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  Info,
  Cookie,
  Sun,
  Moon,
  SlidersHorizontal,
  Wallet,
  BookOpen,
  Calculator,
} from 'lucide-react';
import { APP_INFO } from '../lib/constants';
import {
  ADSENSE_SLOTS,
  getPublicPageFromPath,
  isAdSenseEligiblePublicPage,
  type PublicPageSlug,
} from '../lib/adsense';
import { openCookiePreferencesModal } from '../lib/consent';
import { AdSlot } from './ui/AdSlot';
import { FinancialGuidesSection } from './public/FinancialGuidesSection';
import { PublicCalculatorsSection } from './public/PublicCalculatorsSection';

export { getPublicPageFromPath, type PublicPageSlug };

interface PublicLegalPageProps {
  page: PublicPageSlug;
  guideSlug?: string | null;
  onNavigate: (page: PublicPageSlug | null, guideSlug?: string | null) => void;
  isDark?: boolean;
  onToggleDark?: () => void;
}

export const PublicLegalPage: React.FC<PublicLegalPageProps> = ({
  page,
  guideSlug = null,
  onNavigate,
  isDark,
  onToggleDark,
}) => {
  const navItems: Array<{ id: PublicPageSlug; label: string; icon: React.ElementType }> = [
    { id: 'guias', label: 'Guias', icon: BookOpen },
    { id: 'calculadoras', label: 'Calculadoras', icon: Calculator },
    { id: 'sobre', label: 'Sobre', icon: Info },
    { id: 'privacidade', label: 'Privacidade', icon: ShieldCheck },
    { id: 'cookies', label: 'Cookies', icon: Cookie },
    { id: 'termos', label: 'Termos', icon: FileText },
  ];

  return (
    <div className="min-h-dvh pb-safe bg-(--surface-canvas) text-zinc-900 dark:text-zinc-100 antialiased flex flex-col">
      <header className="sticky top-0 z-30 pt-safe bg-(--surface-sidebar)/90 border-b border-zinc-200/80 dark:border-zinc-800/80 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate(null)}
            className="flex items-center gap-2.5 cursor-pointer group text-left"
          >
            <span className="w-9 h-9 rounded-full bg-indigo-800 dark:bg-white text-white dark:text-indigo-800 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform shrink-0">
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
          </button>

          <div className="flex items-center gap-2">
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <a
                    key={item.id}
                    href={`/${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-zinc-200/75 dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>

            {onToggleDark && (
              <button
                type="button"
                onClick={onToggleDark}
                aria-label={isDark ? 'Tema claro' : 'Tema escuro'}
                className="w-8.5 h-8.5 rounded-lg flex items-center justify-center bg-white dark:bg-[#181715] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao app</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="md:hidden flex items-center gap-1.5 mb-5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`/${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                page === item.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {item.label}
            </a>
          ))}
        </div>

        <article className="bg-(--surface-card) border border-(--border-hairline) rounded-xl p-6 sm:p-10 space-y-6 leading-relaxed">
          {/* ==================== GUIAS DE FINANÇAS PESSOAIS ==================== */}
          {page === 'guias' && (
            <FinancialGuidesSection
              activeGuideSlug={guideSlug}
              onSelectGuide={(slug) => onNavigate('guias', slug)}
              onNavigate={onNavigate}
            />
          )}

          {/* ==================== CALCULADORAS GRATUITAS ==================== */}
          {page === 'calculadoras' && (
            <PublicCalculatorsSection onNavigate={onNavigate} />
          )}

          {/* ==================== POLÍTICA DE PRIVACIDADE (LGPD) ==================== */}
          {page === 'privacidade' && (
            <>
              <div className="border-b border-zinc-200/70 dark:border-[#242730] pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Transparência & Conformidade LGPD (Lei nº 13.709/2018)
                </span>
                <h1 className="font-editorial text-3xl sm:text-4xl text-zinc-900 dark:text-zinc-100 mt-1">
                  Política de Privacidade
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Versão da política: {APP_INFO.policyVersion} • Software v{APP_INFO.version} ({APP_INFO.releaseDate})
                </p>
              </div>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  1. Controlador de Dados e Canal do Encarregado (DPO)
                </h2>
                <p>
                  O tratamento dos dados pessoais no <strong>{APP_INFO.name}</strong> é realizado sob responsabilidade de{' '}
                  <strong>{APP_INFO.providerName}</strong> ({APP_INFO.providerDoc}).
                </p>
                <p>
                  Para dúvidas, solicitações de titulares ou comunicação com o Encarregado pelo Tratamento de Dados Pessoais (DPO), utilize o canal:{' '}
                  <strong className="font-mono text-xs">{APP_INFO.dpoEmail}</strong>.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  2. Minimização de Dados e O Que Coletamos
                </h2>
                <p>
                  Adotamos estritamente o princípio da <strong>minimização de dados</strong> (Art. 6º, III, LGPD):
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                  <li>
                    <strong>Dados obrigatórios de cadastro:</strong> endereço de e-mail e senha (armazenada exclusivamente como hash irreversível <code>bcrypt</code> custo 12).
                  </li>
                  <li>
                    <strong>Dados opcionais de perfil (preenchidos apenas se você desejar):</strong> nome de exibição, avatar, telefone, ocupação e biografia curta.
                  </li>
                  <li>
                    <strong>Registros financeiros informados voluntariamente:</strong> faturas/despesas, receitas, categorias, nomes de contas, pastas, tetos orçamentários, compras futuras planejadas, metas de economia, notas e anexos de comprovantes enviados por você.
                  </li>
                  <li>
                    <strong>Metadados técnicos e de segurança:</strong> data/versão de aceite dos termos, contador de revogação de sessão (<code>tokenVersion</code>) e endereço IP de forma transitória apenas para proteção contra abuso (rate limiting).
                  </li>
                </ul>
                <p className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 rounded-xl p-3">
                  <strong>O que NÃO coletamos:</strong> nunca solicitamos CPF, número completo de cartão de crédito, CVV, senhas bancárias ou conexões automáticas com contas bancárias (Open Finance).
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  3. Bases Legais, Finalidades Documentadas e Retenção
                </h2>
                <div className="overflow-x-auto border border-zinc-200 dark:border-[#242730] rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-zinc-50 dark:bg-[#181b21] text-zinc-600 dark:text-zinc-300">
                      <tr>
                        <th className="p-2.5 font-semibold border-b border-zinc-200 dark:border-[#242730]">Categoria de Dado</th>
                        <th className="p-2.5 font-semibold border-b border-zinc-200 dark:border-[#242730]">Finalidade</th>
                        <th className="p-2.5 font-semibold border-b border-zinc-200 dark:border-[#242730]">Base Legal (LGPD)</th>
                        <th className="p-2.5 font-semibold border-b border-zinc-200 dark:border-[#242730]">Retenção</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/70 dark:divide-[#242730]">
                      <tr>
                        <td className="p-2.5 font-medium">E-mail e senha (hash)</td>
                        <td className="p-2.5">Autenticação, recuperação de acesso (OTP) e isolamento de conta</td>
                        <td className="p-2.5">Execução de contrato (Art. 7º, V)</td>
                        <td className="p-2.5">Enquanto a conta estiver ativa; eliminado imediatamente na exclusão</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">Lançamentos, metas, notas e ajustes</td>
                        <td className="p-2.5">Prestação do serviço de controle financeiro e sincronização entre dispositivos</td>
                        <td className="p-2.5">Execução de contrato (Art. 7º, V)</td>
                        <td className="p-2.5">Enquanto a conta estiver ativa ou até exclusão pelo titular</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">Perfil opcional (telefone, bio, ocupação, foto)</td>
                        <td className="p-2.5">Personalização opcional da conta pelo usuário</td>
                        <td className="p-2.5">Consentimento (Art. 7º, I)</td>
                        <td className="p-2.5">Até remoção pelo titular nos ajustes ou exclusão da conta</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">Códigos OTP e logs de segurança / IP</td>
                        <td className="p-2.5">Prevenção à fraude, bloqueio de força bruta e integridade da API</td>
                        <td className="p-2.5">Legítimo interesse / Segurança (Art. 7º, IX)</td>
                        <td className="p-2.5">OTP expira em 15 min; rate limit em memória (15 min); logs rotacionados sem PII</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">Cookies de publicidade (Google AdSense)</td>
                        <td className="p-2.5">Sustentabilidade gratuita do projeto via anúncios rotulados</td>
                        <td className="p-2.5">Consentimento explícito opt-in (Art. 7º, I)</td>
                        <td className="p-2.5">Somente enquanto o consentimento estiver ativo; revogável em 1 clique</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  4. Operadores / Suboperadores e Transferência Internacional
                </h2>
                <p>
                  Não vendemos nem alugamos seus dados financeiros. Para operar a infraestrutura em nuvem com alta disponibilidade, utilizamos operadores contratados sob acordos de processamento de dados (DPA) e cláusulas contratuais padrão:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                  <li><strong>MongoDB Atlas:</strong> armazenamento isolado do banco de dados com criptografia em trânsito (TLS) e em repouso.</li>
                  <li><strong>Vercel:</strong> hospedagem da aplicação web (PWA) e execução das funções serverless com HTTPS/HSTS.</li>
                  <li><strong>Resend / Provedor SMTP:</strong> envio transacional exclusivo do código de recuperação de senha (OTP).</li>
                  <li><strong>Google AdSense (opcional):</strong> ativado <strong>somente</strong> caso você dê consentimento explícito para cookies de publicidade.</li>
                </ul>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  5. Direitos dos Titulares (Art. 18 da LGPD) e Exclusão Definitiva
                </h2>
                <p>Você pode exercer seus direitos diretamente no aplicativo, sem barreiras:</p>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                  <li><strong>Acesso e Portabilidade:</strong> baixe uma cópia completa dos seus dados em JSON em <em>Configurações → Backup & Dados</em>.</li>
                  <li><strong>Correção e Atualização:</strong> edite qualquer lançamento, perfil ou preferência a qualquer momento.</li>
                  <li><strong>Revogação de Consentimento:</strong> altere suas preferências de cookies em 1 clique clicando no botão abaixo.</li>
                  <li><strong>Eliminação Definitiva de Dados:</strong> exclua permanentemente sua conta e todas as 11 coleções vinculadas em <em>Configurações → Backup & Dados → Excluir Conta</em>.</li>
                </ul>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={openCookiePreferencesModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Gerenciar Consentimento e Cookies</span>
                  </button>
                </div>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  6. Segurança da Informação e Notificação de Incidentes
                </h2>
                <p>
                  Aplicamos HTTPS/TLS com HSTS, cabeçalhos CSP rigorosos, hashing <code>bcrypt</code> (custo 12), tokens JWT assinados com revogação imediata via <code>tokenVersion</code>, bloqueio contra força bruta, criptografia opcional em camada de aplicação (AES-256-GCM) para campos sensíveis e limpeza total de cache local ao sair.
                </p>
                <p>
                  Em caso de incidente de segurança que possa acarretar risco ou dano relevante aos titulares, comprometemo-nos a comunicar a <strong>Autoridade Nacional de Proteção de Dados (ANPD)</strong> e os titulares afetados no prazo legal de até <strong>3 (três) dias úteis</strong>, conforme a Resolução CD/ANPD nº 15/2024.
                </p>
              </section>
            </>
          )}

          {/* ==================== POLÍTICA DE COOKIES ==================== */}
          {page === 'cookies' && (
            <>
              <div className="border-b border-zinc-200/70 dark:border-[#242730] pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Gestão de Consentimento & Armazenamento Local
                </span>
                <h1 className="font-editorial text-3xl sm:text-4xl text-zinc-900 dark:text-zinc-100 mt-1">
                  Política de Cookies
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Versão {APP_INFO.policyVersion} • Última atualização: {APP_INFO.releaseDate}
                </p>
              </div>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">1. Como usamos cookies e armazenamento local</h2>
                <p>
                  O <strong>{APP_INFO.name}</strong> prioriza armazenamento local do navegador (<code>localStorage</code>) e cache de PWA para desempenho e segurança, sem utilizar cookies invasivos de rastreamento próprio. Cookies de terceiros só são ativados mediante seu consentimento expresso.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">2. Categorias utilizadas</h2>
                <div className="overflow-x-auto border border-zinc-200 dark:border-[#242730] rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-zinc-50 dark:bg-[#181b21] text-zinc-600 dark:text-zinc-300">
                      <tr>
                        <th className="p-2.5 font-semibold border-b border-zinc-200 dark:border-[#242730]">Categoria</th>
                        <th className="p-2.5 font-semibold border-b border-zinc-200 dark:border-[#242730]">Tecnologia / Chaves</th>
                        <th className="p-2.5 font-semibold border-b border-zinc-200 dark:border-[#242730]">Finalidade</th>
                        <th className="p-2.5 font-semibold border-b border-zinc-200 dark:border-[#242730]">Ativação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/70 dark:divide-[#242730]">
                      <tr>
                        <td className="p-2.5 font-medium">Estritamente essenciais</td>
                        <td className="p-2.5 font-mono">token, session_*, cookie_consent_v1</td>
                        <td className="p-2.5">Autenticação segura, timeout por inatividade e registro da sua escolha de cookies</td>
                        <td className="p-2.5">Sempre ativo (removido ao sair)</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">Preferências & PWA</td>
                        <td className="p-2.5 font-mono">theme, appPreferences_*, cached_*</td>
                        <td className="p-2.5">Tema claro/escuro, cor de acento, moeda e funcionamento rápido/offline</td>
                        <td className="p-2.5">Controlável na Central de Cookies (limpo ao sair)</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">Publicidade (Terceiros)</td>
                        <td className="p-2.5 font-mono">Google AdSense (IDE, NID, __gads)</td>
                        <td className="p-2.5">Exibição de anúncios rotulados para custear o acesso gratuito</td>
                        <td className="p-2.5">Desativado por padrão (somente após opt-in explícito)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">3. Como alterar ou revogar seu consentimento</h2>
                <p>
                  Você pode ativar ou desativar cookies opcionais a qualquer momento pela nossa Central de Preferências, além de gerenciar anúncios personalizados diretamente nas{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 underline font-medium"
                  >
                    Configurações de Anúncios do Google
                  </a>{' '}
                  ou em{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 underline font-medium"
                  >
                    aboutads.info
                  </a>
                  .
                </p>
                <button
                  type="button"
                  onClick={openCookiePreferencesModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Cookie className="w-3.5 h-3.5" />
                  <span>Abrir Central de Preferências de Cookies</span>
                </button>
              </section>
            </>
          )}

          {/* ==================== TERMOS DE USO & CONSUMIDOR ==================== */}
          {page === 'termos' && (
            <>
              <div className="border-b border-zinc-200/70 dark:border-[#242730] pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Condições Gerais, CDC & Transparência
                </span>
                <h1 className="font-editorial text-3xl sm:text-4xl text-zinc-900 dark:text-zinc-100 mt-1">
                  Termos de Uso
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Versão {APP_INFO.policyVersion} • Software v{APP_INFO.version} ({APP_INFO.releaseDate})
                </p>
              </div>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">1. Identificação do Fornecedor e Objeto</h2>
                <p>
                  A plataforma <strong>{APP_INFO.name}</strong> é operada por <strong>{APP_INFO.providerName}</strong> ({APP_INFO.providerDoc}), com suporte pelo e-mail <strong className="font-mono text-xs">{APP_INFO.supportEmail}</strong>.
                </p>
                <p>
                  O serviço oferece organização financeira pessoal (faturas, receitas, orçamentos, simulação de compras parceladas e metas de economia). A plataforma <strong>não</strong> presta consultoria financeira, contábil, jurídica ou de investimentos.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  2. Transparência de Preços, Cobranças, Cancelamento e Reembolso
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                  <li>
                    <strong>Preço atual transparente:</strong> o acesso completo ao {APP_INFO.name} é atualmente <strong>100% gratuito (R$ 0,00)</strong>, sem exigência de cartão de crédito e sem cobranças ocultas.
                  </li>
                  <li>
                    <strong>Cobranças futuras (se houver planos opcionais):</strong> qualquer plano pago eventualmente introduzido será claramente identificado em Reais (BRL), com detalhamento de periodicidade, renovação e comprovante antes da contratação explícita — nunca cobramos de forma automática sem consentimento prévio.
                  </li>
                  <li>
                    <strong>Cancelamento simplificado:</strong> você pode encerrar sua conta gratuita a qualquer momento e sem atrito em <em>Configurações → Backup & Dados → Excluir Conta</em>. Caso planos pagos venham a ser oferecidos, o cancelamento poderá ser feito online em poucos cliques, sem multa de fidelidade.
                  </li>
                  <li>
                    <strong>Política de reembolso (CDC Art. 49):</strong> em qualquer eventual contratação paga futura, fica assegurado o <strong>direito de arrependimento em até 7 (sete) dias corridos</strong> a partir da contratação, com reembolso integral pelo mesmo meio de pagamento.
                  </li>
                </ul>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  3. Publicidade Transparente e Compromisso com Veracidade
                </h2>
                <p>
                  Para manter o acesso gratuito, espaços discretos de anúncios podem ser exibidos (apenas mediante seu consentimento de cookies de publicidade) e são sempre claramente rotulados como <strong>"Publicidade"</strong>, nunca disfarçados de conteúdo editorial ou recomendação financeira.
                </p>
                <p>
                  <strong>Depoimentos autênticos:</strong> não utilizamos avaliações fabricadas, depoimentos fictícios nem contadores artificiais de usuários.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  4. Transparência sobre Inteligência Artificial e Automação
                </h2>
                <p>
                  Os recursos automáticos da plataforma (como sugestão de categoria por palavras-chave, projeção de parcelas e simulação de saldo futuro) operam por <strong>regras determinísticas e cálculos matemáticos locais/auditáveis</strong>. Não utilizamos modelos de Inteligência Artificial (IA/LLM) para treinar perfis comerciais ou tomar decisões automatizadas de crédito sobre seus dados (Art. 20 da LGPD). Caso recursos opcionais de IA sejam introduzidos no futuro, serão explicitamente sinalizados e exigirão ativação voluntária.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  5. Licenças de Uso e Propriedade Intelectual
                </h2>
                <p>
                  Concedemos a você uma licença pessoal, não exclusiva, revogável e intransferível para uso da aplicação. Os dados financeiros que você insere pertencem exclusivamente a você. O software utiliza bibliotecas de código aberto sob suas respectivas licenças permissivas (MIT/Apache-2.0), incluindo React, Vite, Tailwind CSS, Lucide, Recharts, Express e Mongoose.
                </p>
              </section>

              <section className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  6. Responsabilidade sobre a Conta, Uso Aceitável e Foro
                </h2>
                <p>
                  Você é responsável pela confidencialidade da sua senha (recomendamos senha forte de 8+ caracteres) e pela veracidade dos registros lançados. É vedado utilizar a plataforma para fins ilícitos, automação abusiva ou tentativas de violação de segurança. Estes Termos são regidos pela legislação brasileira (Código de Defesa do Consumidor, Marco Civil da Internet e LGPD).
                </p>
              </section>
            </>
          )}

          {/* ==================== SOBRE ==================== */}
          {page === 'sobre' && (
            <>
              <div className="border-b border-zinc-200/70 dark:border-[#242730] pb-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Conheça a Plataforma
                </span>
                <h1 className="font-editorial text-3xl sm:text-4xl text-zinc-900 dark:text-zinc-100 mt-1">
                  Sobre o {APP_INFO.name}
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Organização financeira pessoal 100% gratuita, transparente e sincronizada em nuvem.
                </p>
              </div>

              <section className="space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                <p>
                  O <strong>{APP_INFO.name}</strong> foi desenvolvido para substituir planilhas complexas por uma experiência moderna, intuitiva e acessível em qualquer dispositivo — desktop ou celular (PWA) — com sincronização automática em tempo real entre dispositivos.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730]">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Faturas & Receitas</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Controle gastos à vista, fixos e parcelados até 240x, separados das suas entradas e com projeção automática determinística.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730]">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Simulador & Metas</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Simule novas compras parceladas nos próximos 6 ou 12 meses e acompanhe desafios de economia personalizados.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730]">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">100% Gratuito & Transparente</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Sem taxas ocultas, sem depoimentos falsos e sem IA opaca. Sustentado opcionalmente por publicidade claramente rotulada.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730]">
                    <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Segurança & LGPD</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      HTTPS/HSTS, senhas em bcrypt, revogação global de sessões, exportação em JSON e exclusão definitiva de conta no próprio app.
                    </p>
                  </div>
                </div>
                <div className="mt-4 p-4 rounded-xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] text-xs space-y-1">
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">Identificação do Fornecedor e Contato</p>
                  <p>Responsável: <strong>{APP_INFO.providerName}</strong> ({APP_INFO.providerDoc})</p>
                  <p>Suporte: <span className="font-mono">{APP_INFO.supportEmail}</span> • Privacidade/DPO: <span className="font-mono">{APP_INFO.dpoEmail}</span></p>
                </div>
              </section>
            </>
          )}
        </article>

        {isAdSenseEligiblePublicPage(page) && (
          <AdSlot slot={ADSENSE_SLOTS.publicPage} className="mt-6" />
        )}
      </main>

      <footer className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 border-t border-zinc-200/80 dark:border-[#20232b] flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <span>{APP_INFO.name} • v{APP_INFO.version}</span>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href="/guias"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('guias');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Guias
          </a>
          <a
            href="/calculadoras"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('calculadoras');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Calculadoras
          </a>
          <a
            href="/sobre"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('sobre');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Sobre
          </a>
          <a
            href="/privacidade"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('privacidade');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Privacidade
          </a>
          <a
            href="/cookies"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('cookies');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Cookies
          </a>
          <a
            href="/termos"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('termos');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Termos de Uso
          </a>
          <button type="button" onClick={openCookiePreferencesModal} className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer">
            Preferências de Cookies
          </button>
        </div>
      </footer>
    </div>
  );
};
