import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Bot,
  X,
  Send,
  RotateCcw,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Calendar,
  CreditCard,
  Tag,
  Layers,
  Repeat,
} from 'lucide-react';
import type { Transaction } from '../types';
import type { DueAlertItem } from '../lib/dateUtils';
import {
  useSettings,
  getBudgets,
  getCategoryLabel,
  getAccountLabel,
} from '../lib/settings';
import { formatCurrency } from '../lib/utils';
import { generateClientId, getCurrentUserId } from '../lib/session';
import {
  processFinanceBotMessage,
  type BotContext,
  type BotMessage,
  type BotTransactionDraft,
} from '../lib/financeBot';

export interface FinanceBotWidgetProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
  transactions: Transaction[];
  expenses: Transaction[];
  incomes: Transaction[];
  filteredExpenses: Transaction[];
  filteredIncomes: Transaction[];
  currentMonthIncome: number;
  currentMonthExpense: number;
  currentCashBalance: number;
  dashboardBalanceWithCarryover: number;
  selectedMonth: number;
  selectedYear: number;
  upcomingBills: DueAlertItem[];
  upcomingIncomes: DueAlertItem[];
  onSaveTransaction: (tx: Transaction) => void | Promise<unknown>;
}

const DEFAULT_PROMPTS = [
  { label: 'Resumo do mês', prompt: 'Resumo do mês' },
  { label: 'Contas a vencer', prompt: 'Quais contas vencem em breve?' },
  { label: 'Orçamentos', prompt: 'Como estão meus orçamentos?' },
  { label: 'Parcelamentos', prompt: 'Como estão meus parcelamentos?' },
  { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
];

function getChatStorageKey(): string {
  const uid = getCurrentUserId();
  return uid ? `finance_bot_chat_${uid}` : 'finance_bot_chat_default';
}

function createWelcomeMessage(userName?: string): BotMessage {
  const firstName = userName ? userName.split(' ')[0] : '';
  return {
    id: 'welcome',
    role: 'bot',
    text: `${firstName ? `Olá, ${firstName}! ` : 'Olá! '}Posso consultar seus gastos, vencimentos, orçamentos e parcelamentos, simular compras ou lançar faturas e receitas por mensagem.`,
    bullets: [
      'Consulte: "Resumo do mês" ou "Quanto gastei com alimentação?"',
      'Lance rápido: "Gastei 45,90 no iFood hoje" ou "Recebi 3500 salário"',
      'Simule: "Posso comprar um celular de 2400 em 12x?"',
    ],
    quickReplies: DEFAULT_PROMPTS,
    createdAt: new Date().toISOString(),
  };
}

function loadSessionMessages(userName?: string): BotMessage[] {
  if (typeof window === 'undefined') return [createWelcomeMessage(userName)];
  try {
    const raw = sessionStorage.getItem(getChatStorageKey());
    if (!raw) return [createWelcomeMessage(userName)];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as BotMessage[];
    }
  } catch {
    // ignore storage errors
  }
  return [createWelcomeMessage(userName)];
}

function formatDateBR(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso || '-';
  const [y, m, d] = iso.substring(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function FinanceBotWidget({
  isOpen,
  onClose,
  userName,
  transactions,
  expenses,
  incomes,
  filteredExpenses,
  filteredIncomes,
  currentMonthIncome,
  currentMonthExpense,
  currentCashBalance,
  dashboardBalanceWithCarryover,
  selectedMonth,
  selectedYear,
  upcomingBills,
  upcomingIncomes,
  onSaveTransaction,
}: FinanceBotWidgetProps) {
  const { categories, accounts } = useSettings();
  const [budgets, setBudgets] = useState<Record<string, number>>(() => getBudgets());
  const [messages, setMessages] = useState<BotMessage[]>(() => loadSessionMessages(userName));
  const [input, setInput] = useState('');
  const [savingDraftId, setSavingDraftId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const refreshBudgets = () => setBudgets(getBudgets());
    window.addEventListener('settings-updated', refreshBudgets);
    window.addEventListener('session-updated', refreshBudgets);
    window.addEventListener('storage', refreshBudgets);
    return () => {
      window.removeEventListener('settings-updated', refreshBudgets);
      window.removeEventListener('session-updated', refreshBudgets);
      window.removeEventListener('storage', refreshBudgets);
    };
  }, []);

  const botContext = useMemo<BotContext>(
    () => ({
      userName,
      transactions,
      expenses,
      incomes,
      filteredExpenses,
      filteredIncomes,
      currentMonthIncome,
      currentMonthExpense,
      currentCashBalance,
      dashboardBalanceWithCarryover,
      selectedMonth,
      selectedYear,
      upcomingBills,
      upcomingIncomes,
      categories,
      accounts,
      budgets,
    }),
    [
      userName,
      transactions,
      expenses,
      incomes,
      filteredExpenses,
      filteredIncomes,
      currentMonthIncome,
      currentMonthExpense,
      currentCashBalance,
      dashboardBalanceWithCarryover,
      selectedMonth,
      selectedYear,
      upcomingBills,
      upcomingIncomes,
      categories,
      accounts,
      budgets,
    ]
  );

  // Persiste histórico apenas na sessão atual do navegador (sem vazar entre sessões)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      sessionStorage.setItem(getChatStorageKey(), JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore quota errors
    }
  }, [messages]);

  // Limpa chat ao trocar de sessão / logout
  useEffect(() => {
    const handleSessionChange = () => {
      setMessages(loadSessionMessages(userName));
    };
    window.addEventListener('session-updated', handleSessionChange);
    return () => window.removeEventListener('session-updated', handleSessionChange);
  }, [userName]);

  // Foco automático e scroll para última mensagem
  useEffect(() => {
    if (!isOpen) return;
    const frame = window.requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, messages]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Fecha com ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const sendMessage = useCallback(
    (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) return;

      const userMsg: BotMessage = {
        id: generateClientId('u'),
        role: 'user',
        text: trimmed,
        createdAt: new Date().toISOString(),
      };

      const reply = processFinanceBotMessage(trimmed, botContext);
      const botMsg: BotMessage = {
        id: generateClientId('b'),
        role: 'bot',
        text: reply.text,
        metrics: reply.metrics,
        bullets: reply.bullets,
        draft: reply.draft,
        draftStatus: reply.draft ? 'pending' : undefined,
        simulation: reply.simulation,
        quickReplies: reply.quickReplies,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg, botMsg].slice(-40));
      setInput('');
    },
    [botContext]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClearChat = () => {
    const fresh = [createWelcomeMessage(userName)];
    setMessages(fresh);
    try {
      sessionStorage.removeItem(getChatStorageKey());
    } catch {
      // ignore
    }
    inputRef.current?.focus();
  };

  const handleToggleDraftPaid = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.draft && m.draftStatus === 'pending'
          ? { ...m, draft: { ...m.draft, isPaid: !m.draft.isPaid } }
          : m
      )
    );
  };

  const handleConfirmDraft = async (msgId: string, draft: BotTransactionDraft) => {
    if (savingDraftId) return;
    setSavingDraftId(msgId);
    try {
      const tx: Transaction = {
        id: generateClientId('tx'),
        date: draft.date,
        description: draft.description,
        amount: draft.amount,
        totalAmount: draft.totalAmount,
        totalInstallments: draft.totalInstallments,
        currentInstallment: draft.currentInstallment,
        category: draft.category,
        type: draft.type,
        account: draft.account,
        isPaid: draft.isPaid,
        isFixed: draft.isFixed,
        recurrence: draft.recurrence,
      };
      const result = await Promise.resolve(onSaveTransaction(tx));
      if (result === false) {
        setMessages((prev) => [
          ...prev,
          {
            id: generateClientId('b'),
            role: 'bot',
            text: `Não foi possível salvar "${draft.description}" no momento. Verifique sua conexão e tente confirmar novamente.`,
            createdAt: new Date().toISOString(),
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev.map((m) => (m.id === msgId ? { ...m, draftStatus: 'saved' as const } : m)),
        {
          id: generateClientId('b'),
          role: 'bot',
          text: `${draft.type === 'income' ? 'Receita' : 'Fatura'} "${draft.description}" (${formatCurrency(
            draft.totalAmount || draft.amount
          )}) registrada com sucesso!`,
          quickReplies: [
            { label: 'Resumo atualizado', prompt: 'Resumo do mês' },
            { label: 'Orçamentos', prompt: 'Como estão meus orçamentos?' },
          ],
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: generateClientId('b'),
          role: 'bot',
          text: `Ocorreu um erro ao salvar "${draft.description}". Você pode tentar confirmar novamente.`,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setSavingDraftId(null);
    }
  };

  const handleCancelDraft = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, draftStatus: 'cancelled' as const } : m))
    );
  };

  const getToneClass = (tone?: 'neutral' | 'positive' | 'negative' | 'warning') => {
    if (tone === 'positive') return 'text-emerald-600 dark:text-emerald-400';
    if (tone === 'negative') return 'text-rose-600 dark:text-rose-400';
    if (tone === 'warning') return 'text-amber-600 dark:text-amber-400';
    return 'text-zinc-900 dark:text-zinc-100';
  };

  const getVerdictClasses = (verdict: 'comfortable' | 'tight' | 'exceeded' | 'no_income') => {
    if (verdict === 'comfortable') {
      return 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300';
    }
    if (verdict === 'tight') {
      return 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300';
    }
    if (verdict === 'exceeded') {
      return 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300';
    }
    return 'bg-zinc-500/10 border-zinc-400/25 text-zinc-700 dark:text-zinc-300';
  };

  if (!isOpen) return null;

  const chatContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Assistente Financeiro"
      className="fixed inset-0 z-70 pointer-events-none flex items-end justify-end sm:p-5 p-0"
    >
      {/* Backdrop on mobile */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-zinc-900/45 dark:bg-black/65 backdrop-blur-xs pointer-events-auto sm:hidden animate-in fade-in"
      />

      <div className="pointer-events-auto relative w-full sm:w-105 h-[84dvh] sm:h-150 max-h-[88dvh] bg-(--surface-card) border-t sm:border border-zinc-200/90 dark:border-[#242730] shadow-2xl rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col z-10 pb-safe animate-in fade-in blur-in zoom-in-95 slide-in-from-bottom-2">
        {/* Header */}
        <div className="relative overflow-hidden px-4 py-3.5 bg-indigo-600 bg-linear-to-r from-indigo-900 via-indigo-700 to-indigo-600 text-white flex items-center justify-between shrink-0">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-8 squire-aurora-beam opacity-60"
              />
              <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-semibold tracking-tight truncate">
                      Assistente Financeiro
                    </h3>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/35 text-[9.5px] font-semibold text-emerald-100 shrink-0">
                      <ShieldCheck className="w-2.5 h-2.5" /> Local
                    </span>
                  </div>
                  <p className="text-[11px] text-white/75 truncate">
                    Offline • Consultas, simulações e lançamentos
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleClearChat}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/15 rounded-xl transition-colors cursor-pointer"
                  title="Limpar conversa"
                  aria-label="Limpar conversa"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/15 rounded-xl transition-colors cursor-pointer"
                  title="Fechar (Esc)"
                  aria-label="Fechar assistente"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-3 bg-zinc-50/70 dark:bg-[#0e1015]/80">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col squire-blur-in ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                        isUser
                          ? 'bg-indigo-600 text-white rounded-br-sm'
                          : 'bg-white dark:bg-[#181b22] text-zinc-800 dark:text-zinc-100 border border-zinc-200/80 dark:border-[#262a35] rounded-bl-sm'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>

                      {/* Metric Grid */}
                      {msg.metrics && msg.metrics.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 mt-2.5">
                          {msg.metrics.map((metric, idx) => (
                            <div
                              key={`${msg.id}-m-${idx}`}
                              className="rounded-xl p-2 bg-zinc-50 dark:bg-[#12151c] border border-zinc-200/70 dark:border-[#262a35]"
                            >
                              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 truncate">
                                {metric.label}
                              </div>
                              <div
                                className={`text-xs sm:text-[13px] font-bold font-mono-numbers mt-0.5 truncate ${getToneClass(
                                  metric.tone
                                )}`}
                              >
                                {metric.value}
                              </div>
                              {metric.sublabel && (
                                <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                                  {metric.sublabel}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Simulation Verdict Card */}
                      {msg.simulation && (
                        <div
                          className={`mt-2.5 rounded-xl p-2.5 border ${getVerdictClasses(
                            msg.simulation.verdict
                          )}`}
                        >
                          <div className="flex items-center gap-1.5 font-semibold text-xs">
                            {msg.simulation.verdict === 'comfortable' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>{msg.simulation.verdictLabel}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 mt-2 text-[11px] opacity-90">
                            <div>
                              <span className="block text-[10px] opacity-75">Impacto mensal</span>
                              <strong className="font-mono-numbers">
                                {msg.simulation.installments}x de {formatCurrency(msg.simulation.monthlyImpact)}
                              </strong>
                            </div>
                            <div>
                              <span className="block text-[10px] opacity-75">
                                Menor saldo ({msg.simulation.lowestBalanceMonthLabel})
                              </span>
                              <strong className="font-mono-numbers">
                                {formatCurrency(msg.simulation.lowestFreeBalance)}
                              </strong>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Bullets */}
                      {msg.bullets && msg.bullets.length > 0 && (
                        <ul className="mt-2 space-y-1.5 text-[12px] text-zinc-700 dark:text-zinc-300">
                          {msg.bullets.map((line, idx) => (
                            <li key={`${msg.id}-b-${idx}`} className="flex items-start gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 mt-1.5 shrink-0" />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Interactive Transaction Draft Card */}
                      {msg.draft && (
                        <div className="mt-3 rounded-xl p-3 bg-zinc-50 dark:bg-[#12151c] border border-zinc-200 dark:border-[#2b303c] space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                msg.draft.type === 'income'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {msg.draft.type === 'income' ? (
                                <TrendingUp className="w-3 h-3" />
                              ) : (
                                <TrendingDown className="w-3 h-3" />
                              )}
                              {msg.draft.type === 'income' ? 'Receita' : 'Fatura / Despesa'}
                            </span>

                            <button
                              type="button"
                              disabled={msg.draftStatus !== 'pending'}
                              onClick={() => handleToggleDraftPaid(msg.id)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                                msg.draftStatus === 'pending' ? 'cursor-pointer' : 'opacity-75'
                              } ${
                                msg.draft.isPaid
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              }`}
                              title="Clique para alternar Pendente / Pago"
                            >
                              {msg.draft.isPaid ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              {msg.draft.isPaid
                                ? msg.draft.type === 'income'
                                  ? 'Recebido'
                                  : 'Pago'
                                : 'Pendente'}
                            </button>
                          </div>

                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs sm:text-sm truncate">
                              {msg.draft.description}
                            </span>
                            <span className="font-bold font-mono-numbers text-sm text-zinc-900 dark:text-white shrink-0">
                              {formatCurrency(msg.draft.amount)}
                              {msg.draft.totalInstallments && msg.draft.totalInstallments > 1
                                ? '/mês'
                                : ''}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5 text-[10.5px] text-zinc-600 dark:text-zinc-300">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1e28] border border-zinc-200/80 dark:border-[#2a2f3b]">
                              <Tag className="w-2.5 h-2.5 text-indigo-600 dark:text-indigo-400" />
                              {getCategoryLabel(msg.draft.category)}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1e28] border border-zinc-200/80 dark:border-[#2a2f3b]">
                              <CreditCard className="w-2.5 h-2.5 text-zinc-400" />
                              {getAccountLabel(msg.draft.account)}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1e28] border border-zinc-200/80 dark:border-[#2a2f3b]">
                              <Calendar className="w-2.5 h-2.5 text-zinc-400" />
                              {formatDateBR(msg.draft.date)}
                            </span>
                            {msg.draft.totalInstallments && msg.draft.totalInstallments > 1 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                                <Layers className="w-2.5 h-2.5" />
                                {msg.draft.totalInstallments}x (total{' '}
                                {formatCurrency(msg.draft.totalAmount || msg.draft.amount * msg.draft.totalInstallments)})
                              </span>
                            )}
                            {msg.draft.isFixed && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                                <Repeat className="w-2.5 h-2.5" />
                                Fixa ({msg.draft.recurrence || 'mensal'})
                              </span>
                            )}
                          </div>

                          {msg.draftStatus === 'pending' && (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                disabled={savingDraftId === msg.id}
                                onClick={() => handleConfirmDraft(msg.id, msg.draft!)}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Confirmar lançamento
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancelDraft(msg.id)}
                                className="px-2.5 py-1.5 rounded-xl bg-zinc-200/70 dark:bg-[#232732] hover:bg-zinc-200 dark:hover:bg-[#2b303e] text-zinc-600 dark:text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          )}

                          {msg.draftStatus === 'saved' && (
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 pt-0.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Lançamento salvo com sucesso
                            </div>
                          )}

                          {msg.draftStatus === 'cancelled' && (
                            <div className="text-[11px] font-medium text-zinc-400 pt-0.5">
                              Lançamento cancelado
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Quick Replies */}
                    {!isUser && msg.quickReplies && msg.quickReplies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5 max-w-[95%]">
                        {msg.quickReplies.map((qr, idx) => (
                          <button
                            key={`${msg.id}-qr-${idx}`}
                            type="button"
                            onClick={() => sendMessage(qr.prompt)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#181b22] hover:bg-indigo-600/10 dark:hover:bg-indigo-600/25 hover:-translate-y-0.5 border border-zinc-200/90 dark:border-[#2a2e3a] text-[11px] font-medium text-indigo-600 dark:text-indigo-300 transition-all duration-200 cursor-pointer shadow-2xs"
                          >
                            <Sparkles className="w-2.5 h-2.5 shrink-0" />
                            <span>{qr.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-3 bg-(--surface-card) border-t border-(--border-hairline) flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                autoCapitalize="sentences"
                autoCorrect="on"
                spellCheck
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder='Ex: "Resumo do mês" ou "Gastei 45 no iFood"'
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-zinc-100/90 dark:bg-[#1a1d25] border border-zinc-200/80 dark:border-[#2a2f3b] text-xs sm:text-[13px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                autoComplete="off"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:hover:bg-indigo-600 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed shadow-sm"
                aria-label="Enviar mensagem"
                title="Enviar"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(chatContent, document.body);
  }
  return chatContent;
}
