import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  X,
  Plus,
  TrendingUp,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Calculator,
  StickyNote,
  Bot,
  Landmark,
  LayoutDashboard,
  ListOrdered,
  ShoppingBag,
  PiggyBank,
  Settings as SettingsIcon,
  Folder,
  CornerDownLeft,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Compass,
  type LucideIcon,
} from 'lucide-react';
import type { Transaction } from '../../types';
import type { AppTab } from '../Header';
import { getCategoryLabel, getCategoryColor, getAccountLabel, getPreferences } from '../../lib/settings';
import { formatCurrency, getCurrencySymbol } from '../../lib/utils';
import { isIncomeDue, getTransactionKey } from '../../lib/dateUtils';

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  isDark: boolean;
  privacyMode: boolean;
  onNavigateTab: (tab: AppTab) => void;
  onOpenNewTransaction: (type: 'expense' | 'income') => void;
  onToggleDark: () => void;
  onTogglePrivacy: () => void;
  onOpenCalculator: () => void;
  onOpenNotes: () => void;
  onOpenBot?: () => void;
  onEditCashBalance?: () => void;
  onStartOnboardingTour?: () => void;
  onSelectTransaction: (tx: Transaction) => void;
}

interface ActionCommand {
  kind: 'action';
  id: string;
  section: 'actions' | 'navigation';
  label: string;
  description: string;
  icon: LucideIcon;
  iconTint?: string;
  shortcut?: string;
  keywords: string;
  run: () => void;
}

interface TransactionCommand {
  kind: 'transaction';
  id: string;
  tx: Transaction;
  categoryLabel: string;
  categoryColor: string;
  accountLabel: string;
  formattedDate: string;
  statusLabel: 'Pago' | 'Pendente' | 'Recebido';
  isSettled: boolean;
  searchHaystack: string;
  run: () => void;
}

type PaletteItem = ActionCommand | TransactionCommand;

interface PaletteGroup {
  id: string;
  title: string;
  count?: number;
  items: PaletteItem[];
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function formatFullDateBR(dateStr: string): string {
  if (!dateStr || typeof dateStr !== 'string') return '--/--/----';
  const clean = dateStr.split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return searchDateFormatter.format(parsed);
}

const searchDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const searchCurrencyFormatters = new Map<string, Intl.NumberFormat>();

function formatUnmaskedAmountForSearch(amount: number, currency: string): string {
  const safeVal = Number.isFinite(amount) ? Math.abs(amount) : 0;
  const locale =
    currency === 'BRL'
      ? 'pt-BR'
      : currency === 'USD'
        ? 'en-US'
        : currency === 'EUR'
          ? 'de-DE'
          : 'en-GB';
  try {
    const cacheKey = `${locale}:${currency}`;
    let fmt = searchCurrencyFormatters.get(cacheKey);
    if (!fmt) {
      fmt = new Intl.NumberFormat(locale, { style: 'currency', currency });
      searchCurrencyFormatters.set(cacheKey, fmt);
    }
    const formatted = fmt.format(safeVal);
    return `${formatted} ${safeVal.toFixed(2)} ${safeVal.toFixed(2).replace('.', ',')} ${Math.round(safeVal)}`;
  } catch {
    return `${safeVal.toFixed(2)} ${safeVal.toFixed(2).replace('.', ',')}`;
  }
}

export function CommandPalette({
  isOpen,
  onClose,
  transactions,
  isDark,
  privacyMode,
  onNavigateTab,
  onOpenNewTransaction,
  onToggleDark,
  onTogglePrivacy,
  onOpenCalculator,
  onOpenNotes,
  onOpenBot,
  onEditCashBalance,
  onStartOnboardingTour,
  onSelectTransaction,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const quickActions = useMemo<ActionCommand[]>(
    () => [
      {
        kind: 'action',
        id: 'action-new-expense',
        section: 'actions',
        label: 'Nova Fatura',
        description: 'Registrar uma nova despesa ou conta',
        icon: Plus,
        iconTint: 'text-indigo-600 dark:text-indigo-300 bg-indigo-500/10 dark:bg-indigo-500/20',
        shortcut: 'N',
        keywords: 'nova fatura despesa gasto conta lancar criar adicionar pagar',
        run: () => {
          onOpenNewTransaction('expense');
          onClose();
        },
      },
      {
        kind: 'action',
        id: 'action-new-income',
        section: 'actions',
        label: 'Nova Receita',
        description: 'Registrar salário, entrada ou recebimento',
        icon: TrendingUp,
        iconTint: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/20',
        keywords: 'nova receita entrada salario ganho deposito criar adicionar receber',
        run: () => {
          onOpenNewTransaction('income');
          onClose();
        },
      },
      {
        kind: 'action',
        id: 'action-toggle-dark',
        section: 'actions',
        label: isDark ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro',
        description: isDark ? 'Tema atual: Escuro' : 'Tema atual: Claro',
        icon: isDark ? Sun : Moon,
        iconTint: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 dark:bg-amber-500/20',
        keywords: 'alternar modo escuro claro tema dark light aparencia cor',
        run: () => {
          onToggleDark();
          onClose();
        },
      },
      {
        kind: 'action',
        id: 'action-toggle-privacy',
        section: 'actions',
        label: privacyMode ? 'Desativar Modo Privacidade' : 'Ativar Modo Privacidade',
        description: privacyMode ? 'Mostrar valores na tela' : 'Ocultar valores sensíveis',
        icon: privacyMode ? Eye : EyeOff,
        iconTint: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 dark:bg-rose-500/20',
        keywords: 'alternar modo privacidade ocultar esconder mostrar valores saldo olho',
        run: () => {
          onTogglePrivacy();
          onClose();
        },
      },
      ...(onEditCashBalance
        ? [
            {
              kind: 'action' as const,
              id: 'action-edit-balance',
              section: 'actions' as const,
              label: 'Editar Saldo Atual (Caixa)',
              description: 'Ajustar manualmente o saldo em caixa para bater com sua conta',
              icon: Landmark,
              iconTint: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/20',
              keywords: 'editar saldo atual caixa ajustar reconciliar valor conta banco dinheiro',
              run: () => {
                onEditCashBalance();
                onClose();
              },
            },
          ]
        : []),
      ...(onOpenBot
        ? [
            {
              kind: 'action' as const,
              id: 'action-finance-bot',
              section: 'actions' as const,
              label: 'Abrir Assistente Financeiro',
              description: 'Chat local para dúvidas, simulações e lançamentos rápidos',
              icon: Bot,
              iconTint: 'text-indigo-600 dark:text-indigo-300 bg-indigo-500/10 dark:bg-indigo-500/20',
              keywords: 'abrir assistente bot chat ia perguntas simular lancar gasto dicas',
              run: () => {
                onOpenBot();
                onClose();
              },
            },
          ]
        : []),
      {
        kind: 'action',
        id: 'action-calculator',
        section: 'actions',
        label: 'Abrir Calculadora',
        description: 'Calculadora rápida flutuante',
        icon: Calculator,
        iconTint: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 dark:bg-sky-500/20',
        keywords: 'abrir calculadora calcular conta matematica soma',
        run: () => {
          onOpenCalculator();
          onClose();
        },
      },
      {
        kind: 'action',
        id: 'action-notes',
        section: 'actions',
        label: 'Abrir Bloco de Notas',
        description: 'Anotações e lembretes financeiros',
        icon: StickyNote,
        iconTint: 'text-violet-600 dark:text-violet-400 bg-violet-500/10 dark:bg-violet-500/20',
        keywords: 'abrir bloco de notas anotacoes lembrete rascunho texto',
        run: () => {
          onOpenNotes();
          onClose();
        },
      },
      ...(onStartOnboardingTour
        ? [
            {
              kind: 'action' as const,
              id: 'action-onboarding-tour',
              section: 'actions' as const,
              label: 'Iniciar Tutorial Guiado',
              description: 'Rever o tour rápido pelos principais recursos do painel',
              icon: Compass,
              iconTint: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/20',
              keywords: 'tutorial guiado tour onboarding guia ajuda primeiros passos comecar',
              run: () => {
                onClose();
                onStartOnboardingTour();
              },
            },
          ]
        : []),
    ],
    [
      isDark,
      privacyMode,
      onOpenNewTransaction,
      onToggleDark,
      onTogglePrivacy,
      onOpenCalculator,
      onOpenNotes,
      onOpenBot,
      onEditCashBalance,
      onStartOnboardingTour,
      onClose,
    ]
  );

  const navigationItems = useMemo<ActionCommand[]>(
    () => [
      {
        kind: 'action',
        id: 'nav-overview',
        section: 'navigation',
        label: 'Painel Geral',
        description: 'Visão geral do caixa, vencimentos e gráficos',
        icon: LayoutDashboard,
        keywords: 'painel geral visao dashboard resumo inicio home overview',
        run: () => {
          onNavigateTab('overview');
          onClose();
        },
      },
      {
        kind: 'action',
        id: 'nav-transactions',
        section: 'navigation',
        label: 'Faturas',
        description: 'Contas fixas, parcelas, pastas e comprovantes',
        icon: ListOrdered,
        keywords: 'faturas despesas contas extrato gastos lancamentos transactions',
        run: () => {
          onNavigateTab('transactions');
          onClose();
        },
      },
      {
        kind: 'action',
        id: 'nav-incomes',
        section: 'navigation',
        label: 'Receitas',
        description: 'Salários, recebimentos e entradas recorrentes',
        icon: TrendingUp,
        keywords: 'receitas entradas salarios ganhos recebimentos incomes',
        run: () => {
          onNavigateTab('incomes');
          onClose();
        },
      },
      {
        kind: 'action',
        id: 'nav-planning',
        section: 'navigation',
        label: 'Compras Futuras',
        description: 'Simular impacto de compras e parcelamentos',
        icon: ShoppingBag,
        keywords: 'compras futuras planejamento simular parcelamento desejos planning',
        run: () => {
          onNavigateTab('planning');
          onClose();
        },
      },
      {
        kind: 'action',
        id: 'nav-savings',
        section: 'navigation',
        label: 'Metas de Economia',
        description: 'Reservas, desafios de depósito e objetivos',
        icon: PiggyBank,
        keywords: 'metas economia poupanca reserva cofrinho objetivos savings',
        run: () => {
          onNavigateTab('savings');
          onClose();
        },
      },
      {
        kind: 'action',
        id: 'nav-settings',
        section: 'navigation',
        label: 'Configurações',
        description: 'Perfil, aparência, categorias, contas e segurança',
        icon: SettingsIcon,
        keywords: 'configuracoes ajustes preferencias perfil categorias contas orcamentos seguranca dados settings',
        run: () => {
          onNavigateTab('settings');
          onClose();
        },
      },
    ],
    [onNavigateTab, onClose]
  );

  const indexedTransactions = useMemo<TransactionCommand[]>(() => {
    if (!isOpen || !transactions.length) return [];

    const currency = typeof window !== 'undefined' ? getPreferences().currency || 'BRL' : 'BRL';

    const sorted = [...transactions].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    return sorted.map((tx) => {
      const categoryLabel = getCategoryLabel(tx.category || 'outros');
      const categoryColor = getCategoryColor(tx.category || 'outros');
      const accountLabel = tx.account ? getAccountLabel(tx.account) : '';
      const formattedDate = formatFullDateBR(tx.date);
      const isIncome = tx.type === 'income';
      const isSettled = isIncome ? isIncomeDue(tx) : Boolean(tx.isPaid);
      const statusLabel: 'Pago' | 'Pendente' | 'Recebido' = isIncome
        ? isSettled
          ? 'Recebido'
          : 'Pendente'
        : isSettled
          ? 'Pago'
          : 'Pendente';

      const amountSearch = formatUnmaskedAmountForSearch(tx.amount, currency);
      const searchHaystack = normalizeText(
        [
          tx.description || '',
          categoryLabel,
          tx.category || '',
          accountLabel,
          tx.account || '',
          tx.group || '',
          amountSearch,
          formattedDate,
          statusLabel,
          isIncome ? 'receita entrada' : 'fatura despesa',
        ].join(' ')
      );

      return {
        kind: 'transaction',
        id: `tx-${getTransactionKey(tx)}`,
        tx,
        categoryLabel,
        categoryColor,
        accountLabel,
        formattedDate,
        statusLabel,
        isSettled,
        searchHaystack,
        run: () => {
          onSelectTransaction(tx);
          onClose();
        },
      };
    });
  }, [isOpen, transactions, onSelectTransaction, onClose]);

  const groups = useMemo<PaletteGroup[]>(() => {
    const normalizedQuery = normalizeText(query);
    const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

    const matchesTokens = (text: string) =>
      tokens.length === 0 || tokens.every((token) => text.includes(token));

    const matchedActions = quickActions.filter((item) =>
      matchesTokens(normalizeText(`${item.label} ${item.description} ${item.keywords}`))
    );

    const matchedNav = navigationItems.filter((item) =>
      matchesTokens(normalizeText(`${item.label} ${item.description} ${item.keywords}`))
    );

    const matchedTransactions =
      tokens.length === 0
        ? indexedTransactions.slice(0, 5)
        : indexedTransactions.filter((item) => matchesTokens(item.searchHaystack)).slice(0, 8);

    const result: PaletteGroup[] = [];

    if (tokens.length > 0) {
      if (matchedTransactions.length > 0) {
        result.push({
          id: 'transactions',
          title: 'Lançamentos (todos os meses)',
          count: matchedTransactions.length,
          items: matchedTransactions,
        });
      }
      if (matchedActions.length > 0) {
        result.push({
          id: 'actions',
          title: 'Ações Rápidas',
          items: matchedActions,
        });
      }
      if (matchedNav.length > 0) {
        result.push({
          id: 'navigation',
          title: 'Navegação',
          items: matchedNav,
        });
      }
    } else {
      result.push({
        id: 'actions',
        title: 'Ações Rápidas',
        items: matchedActions,
      });
      result.push({
        id: 'navigation',
        title: 'Navegação',
        items: matchedNav,
      });
      if (matchedTransactions.length > 0) {
        result.push({
          id: 'recent-transactions',
          title: 'Lançamentos Recentes',
          items: matchedTransactions,
        });
      }
    }

    return result;
  }, [query, quickActions, navigationItems, indexedTransactions]);

  const flatItems = useMemo<PaletteItem[]>(
    () => groups.flatMap((group) => group.items),
    [groups]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (activeIndex >= flatItems.length && flatItems.length > 0) {
      setActiveIndex(flatItems.length - 1);
    }
  }, [activeIndex, flatItems.length]);

  useEffect(() => {
    const activeEl = itemRefs.current[activeIndex];
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const executeActiveItem = useCallback(() => {
    const selected = flatItems[activeIndex];
    if (selected) {
      selected.run();
    }
  }, [flatItems, activeIndex]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (flatItems.length === 0) return;
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (flatItems.length === 0) return;
        setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
        return;
      }

      if (event.key === 'Enter') {
        if (flatItems.length > 0) {
          event.preventDefault();
          executeActiveItem();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, flatItems.length, executeActiveItem, onClose]);

  const formatSignedAmount = (tx: Transaction): string => {
    const sign = tx.type === 'income' ? '+' : '-';
    if (privacyMode) {
      return `${sign} ${getCurrencySymbol()} •••••`;
    }
    return `${sign} ${formatCurrency(Math.abs(tx.amount))}`;
  };

  let runningIndex = -1;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-3 sm:px-4 pt-[8vh] sm:pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Busca global e paleta de comandos"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-zinc-950/55 dark:bg-black/70 backdrop-blur-xs"
            onClick={onClose}
          />

          {/* Command Palette Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -10 }}
            transition={{ type: 'spring', damping: 28, stiffness: 380 }}
            className="relative z-10 w-full max-w-2xl bg-(--surface-card) border border-(--border-hairline) rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-(--border-hairline)">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/12 dark:bg-indigo-500/22 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Search className="w-4 h-4 stroke-[2.2]" />
              </div>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar lançamentos, categorias, pastas ou ações..."
                className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
                aria-label="Buscar comandos e lançamentos"
                autoComplete="off"
                spellCheck={false}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  aria-label="Limpar busca"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="hidden sm:inline-flex items-center px-2 py-1 rounded-md text-[10.5px] font-semibold uppercase tracking-wider bg-zinc-100 dark:bg-[#1d2028] text-zinc-500 dark:text-zinc-400 border border-zinc-200/80 dark:border-[#2b2f3a] hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                aria-label="Fechar paleta"
              >
                ESC
              </button>
            </div>

            {/* Results List */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-2 sm:p-2.5 space-y-3">
              {flatItems.length === 0 ? (
                <div className="py-12 px-4 text-center">
                  <div className="w-11 h-11 mx-auto mb-3 rounded-2xl bg-zinc-100 dark:bg-[#1b1e26] text-zinc-400 dark:text-zinc-500 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                    Nenhum resultado encontrado para &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    Tente buscar por descrição, categoria, conta, pasta ou valor.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      inputRef.current?.focus();
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-300 bg-indigo-500/10 dark:bg-indigo-500/20 hover:bg-indigo-500/15 dark:hover:bg-indigo-500/30 transition-colors cursor-pointer"
                  >
                    Limpar filtro
                  </button>
                </div>
              ) : (
                groups.map((group) => (
                  <div key={group.id} className="space-y-1">
                    <div className="flex items-center justify-between px-2.5 pt-1 pb-0.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        {group.title}
                      </span>
                      {group.count !== undefined && (
                        <span className="text-[10.5px] font-medium text-zinc-400 dark:text-zinc-500 font-mono-numbers">
                          {group.count} {group.count === 1 ? 'item' : 'itens'}
                        </span>
                      )}
                    </div>

                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        runningIndex += 1;
                        const currentIndex = runningIndex;
                        const isActive = currentIndex === activeIndex;

                        if (item.kind === 'action') {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.id}
                              ref={(el) => {
                                itemRefs.current[currentIndex] = el;
                              }}
                              type="button"
                              onMouseEnter={() => setActiveIndex(currentIndex)}
                              onClick={item.run}
                              className={`w-full flex items-center gap-3 px-2.5 sm:px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-indigo-500/12 dark:bg-indigo-500/22 text-indigo-800 dark:text-white'
                                  : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-white/4'
                              }`}
                            >
                              <span
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  item.iconTint ||
                                  (isActive
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-zinc-100 dark:bg-[#1c1f28] text-zinc-500 dark:text-zinc-400')
                                }`}
                              >
                                <Icon className="w-4 h-4 stroke-2" />
                              </span>

                              <div className="flex-1 min-w-0">
                                <div className="text-[13.5px] font-semibold truncate">
                                  {item.label}
                                </div>
                                <div className="text-[11.5px] text-zinc-500 dark:text-zinc-400 truncate">
                                  {item.description}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {item.shortcut && (
                                  <kbd className="inline-flex items-center justify-center min-w-6 h-5 px-1.5 rounded-md text-[10.5px] font-semibold font-mono bg-zinc-100 dark:bg-[#1d2028] text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-[#2d323e]">
                                    {item.shortcut}
                                  </kbd>
                                )}
                                {isActive && (
                                  <CornerDownLeft className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                                )}
                              </div>
                            </button>
                          );
                        }

                        // Transaction item
                        const { tx } = item;
                        const isIncome = tx.type === 'income';
                        return (
                          <button
                            key={item.id}
                            ref={(el) => {
                              itemRefs.current[currentIndex] = el;
                            }}
                            type="button"
                            onMouseEnter={() => setActiveIndex(currentIndex)}
                            onClick={item.run}
                            className={`w-full flex items-center gap-3 px-2.5 sm:px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-indigo-500/12 dark:bg-indigo-500/22'
                                : 'hover:bg-zinc-100/80 dark:hover:bg-white/4'
                            }`}
                          >
                            {/* Category Dot */}
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 ring-4 ring-zinc-100 dark:ring-white/5"
                              style={{ backgroundColor: item.categoryColor }}
                              aria-hidden="true"
                            />

                            {/* Main Metadata */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[13.5px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                  {tx.description || 'Sem descrição'}
                                </span>
                                {tx.group && (
                                  <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-zinc-100 dark:bg-[#1e222b] text-zinc-600 dark:text-zinc-300 shrink-0 max-w-28 truncate">
                                    <Folder className="w-2.5 h-2.5 shrink-0" />
                                    <span className="truncate">{tx.group}</span>
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11.5px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                <span className="truncate max-w-36">{item.categoryLabel}</span>
                                {item.accountLabel && (
                                  <>
                                    <span className="text-zinc-300 dark:text-zinc-600">•</span>
                                    <span className="truncate max-w-32">{item.accountLabel}</span>
                                  </>
                                )}
                                <span className="text-zinc-300 dark:text-zinc-600">•</span>
                                <span className="font-mono-numbers">{item.formattedDate}</span>
                              </div>
                            </div>

                            {/* Status Badge + Signed Amount */}
                            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-2.5 shrink-0">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide ${
                                  item.isSettled
                                    ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                                }`}
                              >
                                {item.statusLabel}
                              </span>
                              <span
                                className={`text-[13px] font-semibold font-mono-numbers whitespace-nowrap ${
                                  isIncome
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {formatSignedAmount(tx)}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Keyboard Hints */}
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-zinc-200/80 dark:border-[#242730] bg-zinc-50/80 dark:bg-[#0e1015] text-[11px] text-zinc-500 dark:text-zinc-400">
              <div className="flex items-center flex-wrap gap-x-3.5 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <kbd className="inline-flex items-center justify-center w-4.5 h-4.5 rounded bg-white dark:bg-[#1a1d24] border border-zinc-200 dark:border-[#2a2e39] text-zinc-600 dark:text-zinc-300">
                    <ArrowUp className="w-2.5 h-2.5" />
                  </kbd>
                  <kbd className="inline-flex items-center justify-center w-4.5 h-4.5 rounded bg-white dark:bg-[#1a1d24] border border-zinc-200 dark:border-[#2a2e39] text-zinc-600 dark:text-zinc-300">
                    <ArrowDown className="w-2.5 h-2.5" />
                  </kbd>
                  <span>Navegar</span>
                </span>

                <span className="inline-flex items-center gap-1">
                  <kbd className="inline-flex items-center justify-center px-1 h-4.5 rounded bg-white dark:bg-[#1a1d24] border border-zinc-200 dark:border-[#2a2e39] text-zinc-600 dark:text-zinc-300">
                    <CornerDownLeft className="w-2.5 h-2.5" />
                  </kbd>
                  <span>Selecionar</span>
                </span>

                <span className="inline-flex items-center gap-1">
                  <kbd className="inline-flex items-center justify-center px-1.5 h-4.5 rounded bg-white dark:bg-[#1a1d24] border border-zinc-200 dark:border-[#2a2e39] text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                    ESC
                  </kbd>
                  <span>Fechar</span>
                </span>
              </div>

              <span className="hidden sm:inline-flex items-center gap-1 shrink-0">
                <kbd className="inline-flex items-center justify-center px-1.5 h-4.5 rounded bg-white dark:bg-[#1a1d24] border border-zinc-200 dark:border-[#2a2e39] text-[10px] font-semibold font-mono text-zinc-600 dark:text-zinc-300">
                  Ctrl+K
                </kbd>
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
