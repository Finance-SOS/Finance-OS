import {
  LayoutDashboard,
  ListOrdered,
  SettingsIcon,
  ShoppingBag,
  PiggyBank,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

export type ViewMode = 'month' | '7days' | '30days' | 'custom';
export type AppTab = 'overview' | 'transactions' | 'incomes' | 'planning' | 'savings' | 'settings';

export interface NavTabItem {
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

export const NAV_TABS: NavTabItem[] = [
  { id: 'overview', label: 'Visão Geral', shortLabel: 'Painel', icon: LayoutDashboard },
  { id: 'transactions', label: 'Faturas', shortLabel: 'Faturas', icon: ListOrdered },
  { id: 'incomes', label: 'Receitas', shortLabel: 'Receitas', icon: TrendingUp },
  { id: 'planning', label: 'Compras', shortLabel: 'Compras', icon: ShoppingBag },
  { id: 'savings', label: 'Metas', shortLabel: 'Metas', icon: PiggyBank },
  { id: 'settings', label: 'Ajustes', shortLabel: 'Ajustes', icon: SettingsIcon },
];

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function formatHeaderDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
      .format(date)
      .replace(/\.$/, '');
  } catch {
    return date.toLocaleDateString('pt-BR');
  }
}

export function getPageMeta(
  currentTab: AppTab,
  userFirstName: string
): { title: string; subtitle: string } {
  const pageMeta: Record<AppTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Visão Financeira',
      subtitle: `${getGreeting()}, ${userFirstName} — veja como estão seu caixa, vencimentos e metas agora.`,
    },
    transactions: {
      title: 'Faturas e Despesas',
      subtitle: 'Controle contas fixas, parcelas, pastas e comprovantes em um só lugar.',
    },
    incomes: {
      title: 'Receitas e Entradas',
      subtitle: 'Acompanhe salários, recebimentos previstos e entradas recorrentes.',
    },
    planning: {
      title: 'Compras Futuras',
      subtitle: 'Simule o impacto de compras parceladas no seu orçamento dos próximos meses.',
    },
    savings: {
      title: 'Metas de Economia',
      subtitle: 'Acompanhe reservas, desafios de depósito e objetivos passo a passo.',
    },
    settings: {
      title: 'Configurações',
      subtitle: 'Gerencie perfil, aparência, categorias, contas bancárias e privacidade.',
    },
  };

  return pageMeta[currentTab];
}
