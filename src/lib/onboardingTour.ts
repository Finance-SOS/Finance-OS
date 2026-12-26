import { getUserScopedStorageKey } from './session';

export type OnboardingStepId =
  | 'welcome'
  | 'navigation'
  | 'cash'
  | 'quick-actions'
  | 'period'
  | 'utilities'
  | 'assistant';

export interface OnboardingTourStep {
  id: OnboardingStepId;
  badge: string;
  title: string;
  description: string;
  tip?: string;
  /** Seletores em ordem de prioridade (primeiro elemento visível encontrado recebe o spotlight) */
  targetSelectors?: string[];
  placement?: 'auto' | 'bottom' | 'top' | 'center';
}

export const ONBOARDING_STORAGE_BASE_KEY = 'finance_os_onboarding_completed';

export const ONBOARDING_TOUR_STEPS: OnboardingTourStep[] = [
  {
    id: 'welcome',
    badge: 'Bem-vindo ao Finance OS',
    title: 'Seu dinheiro organizado com clareza',
    description:
      'Faça um tour rápido de 30 segundos pelos principais recursos do painel. Você pode avançar pelas setas do teclado, pular quando quiser ou rever este guia no menu do seu perfil.',
    tip: 'Tudo sincroniza automaticamente entre computador, navegador e app Android.',
    placement: 'center',
  },
  {
    id: 'navigation',
    badge: 'Navegação',
    title: 'Seis módulos em um só lugar',
    description:
      'Alterne entre Visão Geral, Faturas, Receitas, Compras Futuras, Metas de Economia e Ajustes para acompanhar toda a sua rotina financeira sem planilhas.',
    tip: 'No celular, a barra fixa na parte inferior deixa os módulos sempre ao alcance do polegar.',
    targetSelectors: ['[data-tour="desktop-nav"]', '[data-tour="mobile-nav"]'],
    placement: 'auto',
  },
  {
    id: 'cash',
    badge: 'Caixa ao vivo',
    title: 'Saldo real disponível hoje',
    description:
      'O indicador de Caixa soma automaticamente o saldo acumulado de meses anteriores com receitas já vencidas e desconta apenas faturas pagas — sem inflar seu saldo com dinheiro futuro.',
    tip: 'Clique no Caixa sempre que quiser ajustar ou definir um saldo inicial manual.',
    targetSelectors: ['[data-tour="cash-pill"]'],
    placement: 'bottom',
  },
  {
    id: 'quick-actions',
    badge: 'Lançamentos rápidos',
    title: 'Registre faturas e receitas em segundos',
    description:
      'Use Nova Receita e Nova Fatura para lançar gastos à vista, fixos ou parcelados em até 240x. Na aba Faturas você também pode importar extratos em CSV e OFX com detecção de duplicadas.',
    tip: 'Atalho no teclado: pressione N em qualquer tela para abrir uma nova fatura.',
    targetSelectors: ['[data-tour="quick-actions"]', '[data-tour="mobile-add"]'],
    placement: 'auto',
  },
  {
    id: 'period',
    badge: 'Filtro de período',
    title: 'Navegue entre meses e projeções',
    description:
      'Avance ou volte meses, filtre pelos últimos 7 ou 30 dias ou escolha um intervalo personalizado para enxergar parcelas futuras e a evolução do seu orçamento.',
    tip: 'Parcelas e despesas fixas são projetadas automaticamente nos próximos meses.',
    targetSelectors: ['[data-tour="period-selector"]'],
    placement: 'bottom',
  },
  {
    id: 'utilities',
    badge: 'Produtividade & Privacidade',
    title: 'Privacidade, alertas e busca global',
    description:
      'Oculte todos os valores em 1 clique no Modo Privacidade, confira contas perto do vencimento no sininho, abra a Calculadora ou Notas e use Ctrl+K para buscar qualquer lançamento.',
    tip: 'Você também pode personalizar cores, tema claro/escuro e avatar em Ajustes.',
    targetSelectors: ['[data-tour="utility-controls"]'],
    placement: 'bottom',
  },
  {
    id: 'assistant',
    badge: 'Assistente 100% Local',
    title: 'Converse com suas finanças com privacidade',
    description:
      'Abra o Assistente para perguntar sobre seu saldo, simular compras parceladas ou lançar despesas por texto (ex.: "Gastei 45,90 no iFood hoje"). Tudo roda 100% no seu dispositivo.',
    tip: 'Nenhuma mensagem é enviada para APIs externas e o histórico é limpo ao sair.',
    targetSelectors: ['[data-tour="finance-bot"]'],
    placement: 'top',
  },
];

export function hasCompletedLocalOnboarding(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const key = getUserScopedStorageKey(ONBOARDING_STORAGE_BASE_KEY);
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

export function markLocalOnboardingCompleted(): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getUserScopedStorageKey(ONBOARDING_STORAGE_BASE_KEY);
    localStorage.setItem(key, 'true');
  } catch {
    // ignora erro de quota/privacidade do storage
  }
}

export function resetLocalOnboardingCompleted(): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getUserScopedStorageKey(ONBOARDING_STORAGE_BASE_KEY);
    localStorage.removeItem(key);
  } catch {
    // ignora
  }
}

export function shouldAutoStartOnboarding(params: {
  onboardingCompletedPref: boolean;
  localCompleted: boolean;
  isLoading: boolean;
  isBootstrapSynced: boolean;
  allowOfflineCacheView: boolean;
}): boolean {
  if (params.onboardingCompletedPref || params.localCompleted) return false;
  if (params.isLoading) return false;
  return params.isBootstrapSynced || params.allowOfflineCacheView;
}

export interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function computeTourCardPosition(
  targetRect: SpotlightRect | null,
  viewport: { width: number; height: number },
  cardSize: { width: number; height: number },
  preferredPlacement: OnboardingTourStep['placement'] = 'auto'
): { top: number; left: number; centered: boolean } {
  const margin = 14;
  const gap = 14;
  const effectiveWidth = Math.min(cardSize.width, Math.max(260, viewport.width - margin * 2));
  const effectiveHeight = Math.min(cardSize.height, Math.max(200, viewport.height - margin * 2));

  if (!targetRect || preferredPlacement === 'center') {
    return {
      top: Math.max(margin, Math.round((viewport.height - effectiveHeight) / 2)),
      left: Math.max(margin, Math.round((viewport.width - effectiveWidth) / 2)),
      centered: true,
    };
  }

  const spaceBelow = viewport.height - (targetRect.top + targetRect.height) - margin;
  const spaceAbove = targetRect.top - margin;

  let placeTop = false;
  if (preferredPlacement === 'top') {
    placeTop = spaceAbove >= effectiveHeight + gap || spaceAbove > spaceBelow;
  } else if (preferredPlacement === 'bottom') {
    placeTop = spaceBelow < effectiveHeight + gap && spaceAbove > spaceBelow;
  } else {
    placeTop = spaceBelow < effectiveHeight + gap && spaceAbove > spaceBelow;
  }

  let top = placeTop
    ? targetRect.top - effectiveHeight - gap
    : targetRect.top + targetRect.height + gap;

  top = Math.max(margin, Math.min(viewport.height - effectiveHeight - margin, Math.round(top)));

  const centeredLeft = targetRect.left + targetRect.width / 2 - effectiveWidth / 2;
  const left = Math.max(
    margin,
    Math.min(viewport.width - effectiveWidth - margin, Math.round(centeredLeft))
  );

  return { top, left, centered: false };
}
