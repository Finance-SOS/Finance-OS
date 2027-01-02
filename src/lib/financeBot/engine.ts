import { buildMonthlyForecast, getStoredFuturePurchases } from '../futurePurchases';
import { buildInstallmentsTimeline } from '../installmentsTimeline';
import { formatGoalMonthYear, getGoalStats, getStoredSavingsGoals } from '../savingsGoals';
import { getCategoryBudget, getCategoryLabel, resolveCategoryKey } from '../settings';
import { formatCurrency, getLocalISODate } from '../utils';
import {
  normalizeBotText,
  parseSimulationCommand,
  parseTransactionCommand,
} from './parseCommand';
import type { BotContext, BotResponse } from './types';

const FULL_MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function getPeriodLabel(ctx: BotContext): string {
  const m = FULL_MONTHS[ctx.selectedMonth] || '';
  return `${m}/${ctx.selectedYear}`;
}

function formatDateBR(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso || '-';
  const [y, m, d] = iso.substring(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

function buildCategoryTotals(ctx: BotContext): Array<{
  id: string;
  label: string;
  total: number;
  count: number;
  budget: number;
}> {
  const map = new Map<string, { total: number; count: number }>();

  for (const tx of ctx.filteredExpenses) {
    const key = resolveCategoryKey(tx.category || 'outros', ctx.categories);
    const prev = map.get(key) || { total: 0, count: 0 };
    prev.total += Number(tx.amount) || 0;
    prev.count += 1;
    map.set(key, prev);
  }

  return Array.from(map.entries())
    .map(([id, data]) => {
      const cat = ctx.categories.find((c) => c.id === id);
      const label = cat?.label || getCategoryLabel(id);
      const budget = getCategoryBudget(ctx.budgets, id, label);
      return {
        id,
        label,
        total: Number(data.total.toFixed(2)),
        count: data.count,
        budget,
      };
    })
    .sort((a, b) => b.total - a.total);
}

function handleSummaryIntent(ctx: BotContext): BotResponse {
  const periodLabel = getPeriodLabel(ctx);
  const monthBalance = Number((ctx.currentMonthIncome - ctx.currentMonthExpense).toFixed(2));
  const pendingExpenses = ctx.filteredExpenses.filter((tx) => !tx.isPaid);
  const pendingTotal = pendingExpenses.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  const savingsRate =
    ctx.currentMonthIncome > 0
      ? Math.round(((ctx.currentMonthIncome - ctx.currentMonthExpense) / ctx.currentMonthIncome) * 100)
      : 0;

  const bullets: string[] = [];
  if (pendingExpenses.length > 0) {
    bullets.push(
      `Você tem ${pendingExpenses.length} ${pendingExpenses.length === 1 ? 'fatura pendente' : 'faturas pendentes'} somando ${formatCurrency(pendingTotal)}.`
    );
  } else if (ctx.filteredExpenses.length > 0) {
    bullets.push('Todas as faturas deste período já estão pagas!');
  }

  if (ctx.currentMonthIncome > 0) {
    bullets.push(
      savingsRate >= 20
        ? `Taxa de poupança estimada de ${savingsRate}% — excelente margem!`
        : savingsRate >= 0
          ? `Taxa de poupança estimada de ${savingsRate}% no período.`
          : `Despesas estão ${Math.abs(savingsRate)}% acima das receitas do período.`
    );
  }

  const topCat = buildCategoryTotals(ctx)[0];
  if (topCat) {
    bullets.push(`Maior categoria de gasto: ${topCat.label} (${formatCurrency(topCat.total)}).`);
  }

  return {
    text: `Aqui está o resumo financeiro de ${periodLabel}:`,
    metrics: [
      { label: 'Receitas', value: formatCurrency(ctx.currentMonthIncome), tone: 'positive' },
      { label: 'Despesas', value: formatCurrency(ctx.currentMonthExpense), tone: 'negative' },
      {
        label: 'Saldo do Período',
        value: formatCurrency(monthBalance),
        tone: monthBalance >= 0 ? 'positive' : 'negative',
      },
      {
        label: 'Caixa Atual',
        value: formatCurrency(ctx.currentCashBalance),
        tone: ctx.currentCashBalance >= 0 ? 'neutral' : 'warning',
      },
    ],
    bullets,
    quickReplies: [
      { label: 'Maiores gastos', prompt: 'Quais são meus maiores gastos?' },
      { label: 'Contas a vencer', prompt: 'Quais contas vencem em breve?' },
      { label: 'Orçamentos', prompt: 'Como estão meus orçamentos?' },
      { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
    ],
  };
}

function handleExpensesIntent(ctx: BotContext, norm: string): BotResponse {
  const periodLabel = getPeriodLabel(ctx);
  const categoryTotals = buildCategoryTotals(ctx);

  // Verifica se o usuário perguntou por uma categoria específica
  const matchedCategory = ctx.categories.find((cat) => {
    const labelNorm = normalizeBotText(cat.label);
    const idNorm = normalizeBotText(cat.id.replace(/_/g, ' '));
    return (
      (labelNorm.length >= 3 && norm.includes(labelNorm)) ||
      (idNorm.length >= 3 && norm.includes(idNorm)) ||
      (Array.isArray(cat.keywords) &&
        cat.keywords.some((kw) => kw.length >= 3 && norm.includes(normalizeBotText(kw))))
    );
  });

  if (matchedCategory) {
    const matchingTxs = ctx.filteredExpenses.filter(
      (tx) => resolveCategoryKey(tx.category || 'outros', ctx.categories) === matchedCategory.id
    );
    const total = matchingTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
    const budget = getCategoryBudget(ctx.budgets, matchedCategory.id, matchedCategory.label);
    const sharePct =
      ctx.currentMonthExpense > 0 ? Math.round((total / ctx.currentMonthExpense) * 100) : 0;

    const topItems = [...matchingTxs]
      .sort((a, b) => (b.amount || 0) - (a.amount || 0))
      .slice(0, 4)
      .map((tx) => `${tx.description}: ${formatCurrency(tx.amount)} (${formatDateBR(tx.date)})`);

    return {
      text:
        matchingTxs.length > 0
          ? `Em ${periodLabel}, você teve ${matchingTxs.length} ${matchingTxs.length === 1 ? 'lançamento' : 'lançamentos'} em ${matchedCategory.label}:`
          : `Não encontrei gastos na categoria ${matchedCategory.label} em ${periodLabel}.`,
      metrics: [
        { label: matchedCategory.label, value: formatCurrency(total), tone: 'negative' },
        { label: '% do Total', value: `${sharePct}%`, tone: 'neutral' },
        ...(budget > 0
          ? [
              {
                label: 'Teto Mensal',
                value: formatCurrency(budget),
                tone: (total > budget ? 'negative' : 'positive') as 'negative' | 'positive',
                sublabel:
                  total > budget
                    ? `Excedido em ${formatCurrency(total - budget)}`
                    : `Restam ${formatCurrency(budget - total)}`,
              },
            ]
          : []),
      ],
      bullets: topItems.length > 0 ? topItems : undefined,
      quickReplies: [
        { label: 'Todos os orçamentos', prompt: 'Como estão meus orçamentos?' },
        { label: 'Resumo do mês', prompt: 'Resumo do mês' },
      ],
    };
  }

  // Busca por descrição específica (ex: "quanto gastei no ifood" / "gastos com uber")
  const termMatch = norm.match(/(?:com|no|na|em|sobre)\s+([a-z0-9\s]{3,30})$/);
  if (termMatch) {
    const term = termMatch[1].trim();
    if (!['mes', 'periodo', 'total', 'geral', 'categoria', 'categorias', 'despesas', 'gastos'].includes(term)) {
      const matchedTxs = ctx.filteredExpenses.filter((tx) =>
        normalizeBotText(tx.description || '').includes(term)
      );
      if (matchedTxs.length > 0) {
        const total = matchedTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
        return {
          text: `Encontrei ${matchedTxs.length} ${matchedTxs.length === 1 ? 'gasto' : 'gastos'} com "${term}" em ${periodLabel}:`,
          metrics: [
            { label: `Total ("${term}")`, value: formatCurrency(total), tone: 'negative' },
            { label: 'Lançamentos', value: String(matchedTxs.length), tone: 'neutral' },
          ],
          bullets: matchedTxs
            .slice(0, 5)
            .map((tx) => `${tx.description}: ${formatCurrency(tx.amount)} (${formatDateBR(tx.date)})`),
          quickReplies: [{ label: 'Maiores gastos', prompt: 'Quais são meus maiores gastos?' }],
        };
      }
    }
  }

  if (ctx.filteredExpenses.length === 0) {
    return {
      text: `Você ainda não tem despesas registradas em ${periodLabel}.`,
      quickReplies: [
        { label: 'Lançar exemplo', prompt: 'Gastei 45,90 no iFood hoje' },
        { label: 'Ver resumo', prompt: 'Resumo do mês' },
      ],
    };
  }

  const paidTotal = ctx.filteredExpenses
    .filter((t) => t.isPaid)
    .reduce((sum, t) => sum + (t.amount || 0), 0);
  const pendingTotal = Math.max(0, ctx.currentMonthExpense - paidTotal);

  const topExpenses = [...ctx.filteredExpenses]
    .sort((a, b) => (b.amount || 0) - (a.amount || 0))
    .slice(0, 5);

  const bullets =
    /\b(?:categoria|categorias)\b/.test(norm)
      ? categoryTotals.slice(0, 5).map((c) => {
          const pct = ctx.currentMonthExpense > 0 ? Math.round((c.total / ctx.currentMonthExpense) * 100) : 0;
          return `${c.label}: ${formatCurrency(c.total)} (${pct}% • ${c.count}x)`;
        })
      : topExpenses.map(
          (tx) =>
            `${tx.description}: ${formatCurrency(tx.amount)} — ${getCategoryLabel(tx.category)} (${tx.isPaid ? 'Pago' : 'Pendente'})`
        );

  return {
    text: /\b(?:categoria|categorias)\b/.test(norm)
      ? `Seus gastos por categoria em ${periodLabel}:`
      : `Seus maiores gastos em ${periodLabel} (${ctx.filteredExpenses.length} faturas no total):`,
    metrics: [
      { label: 'Total Despesas', value: formatCurrency(ctx.currentMonthExpense), tone: 'negative' },
      { label: 'Já Pago', value: formatCurrency(paidTotal), tone: 'positive' },
      { label: 'Pendente', value: formatCurrency(pendingTotal), tone: pendingTotal > 0 ? 'warning' : 'neutral' },
    ],
    bullets,
    quickReplies: [
      { label: 'Gastos por categoria', prompt: 'Gastos por categoria' },
      { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
    ],
  };
}

function handleIncomesIntent(ctx: BotContext): BotResponse {
  const periodLabel = getPeriodLabel(ctx);
  if (ctx.filteredIncomes.length === 0) {
    return {
      text: `Não há receitas registradas em ${periodLabel}. Você pode lançar uma agora dizendo, por exemplo: "Recebi 3500 salário".`,
      quickReplies: [
        { label: 'Lançar receita', prompt: 'Recebi 3500 salário hoje' },
        { label: 'Resumo do mês', prompt: 'Resumo do mês' },
      ],
    };
  }

  const topIncomes = [...ctx.filteredIncomes]
    .sort((a, b) => (b.amount || 0) - (a.amount || 0))
    .slice(0, 5)
    .map((tx) => `${tx.description}: ${formatCurrency(tx.amount)} (${formatDateBR(tx.date)})`);

  return {
    text: `Suas receitas em ${periodLabel} somam ${formatCurrency(ctx.currentMonthIncome)}:`,
    metrics: [
      { label: 'Total Receitas', value: formatCurrency(ctx.currentMonthIncome), tone: 'positive' },
      { label: 'Entradas', value: String(ctx.filteredIncomes.length), tone: 'neutral' },
    ],
    bullets: topIncomes,
    quickReplies: [
      { label: 'Resumo do mês', prompt: 'Resumo do mês' },
      { label: 'Simular compra', prompt: 'Posso comprar algo de 1200 em 6x?' },
    ],
  };
}

function handleBillsIntent(ctx: BotContext): BotResponse {
  const overdue = ctx.upcomingBills.filter((b) => b.urgency === 'overdue');
  const todayBills = ctx.upcomingBills.filter((b) => b.urgency === 'today');
  const soon = ctx.upcomingBills.filter((b) => b.urgency === 'soon');

  const pendingInMonth = ctx.filteredExpenses.filter((tx) => !tx.isPaid);
  const pendingInMonthTotal = pendingInMonth.reduce((sum, tx) => sum + (tx.amount || 0), 0);

  if (ctx.upcomingBills.length === 0 && pendingInMonth.length === 0) {
    return {
      text: 'Tudo em dia! Você não tem contas vencidas, vencendo em breve ou pendentes neste período.',
      metrics: [
        { label: 'Pendências', value: '0', tone: 'positive' },
        { label: 'Caixa Atual', value: formatCurrency(ctx.currentCashBalance), tone: 'neutral' },
      ],
      quickReplies: [
        { label: 'Resumo do mês', prompt: 'Resumo do mês' },
        { label: 'Ver parcelamentos', prompt: 'Como estão meus parcelamentos?' },
      ],
    };
  }

  const bullets: string[] = [];
  for (const item of overdue.slice(0, 3)) {
    bullets.push(
      `[Atrasada ${Math.abs(item.diffDays)}d] ${item.description}: ${formatCurrency(item.amount)} (${formatDateBR(item.date)})`
    );
  }
  for (const item of todayBills.slice(0, 3)) {
    bullets.push(`[Vence hoje] ${item.description}: ${formatCurrency(item.amount)}`);
  }
  for (const item of soon.slice(0, 3)) {
    bullets.push(
      `[Em ${item.diffDays}d] ${item.description}: ${formatCurrency(item.amount)} (${formatDateBR(item.date)})`
    );
  }
  if (bullets.length === 0) {
    for (const tx of pendingInMonth.slice(0, 5)) {
      bullets.push(`${tx.description}: ${formatCurrency(tx.amount)} — vence em ${formatDateBR(tx.date)}`);
    }
  }

  return {
    text:
      overdue.length > 0
        ? `Atenção: você tem ${overdue.length} ${overdue.length === 1 ? 'conta atrasada' : 'contas atrasadas'} e ${pendingInMonth.length} pendência(s) no período.`
        : `Confira suas contas pendentes e próximos vencimentos:`,
    metrics: [
      { label: 'Atrasadas', value: String(overdue.length), tone: overdue.length > 0 ? 'negative' : 'positive' },
      { label: 'Vencem Hoje', value: String(todayBills.length), tone: todayBills.length > 0 ? 'warning' : 'neutral' },
      { label: 'Total Pendente (Mês)', value: formatCurrency(pendingInMonthTotal), tone: 'warning' },
    ],
    bullets,
    quickReplies: [
      { label: 'Resumo do mês', prompt: 'Resumo do mês' },
      { label: 'Orçamentos', prompt: 'Como estão meus orçamentos?' },
    ],
  };
}

function handleBudgetsIntent(ctx: BotContext): BotResponse {
  const periodLabel = getPeriodLabel(ctx);
  const totalsByCat = new Map<string, number>();
  for (const tx of ctx.filteredExpenses) {
    const key = resolveCategoryKey(tx.category || 'outros', ctx.categories);
    totalsByCat.set(key, (totalsByCat.get(key) || 0) + (Number(tx.amount) || 0));
  }

  const budgeted = ctx.categories
    .map((cat) => {
      const limit = getCategoryBudget(ctx.budgets, cat.id, cat.label);
      const spent = Number((totalsByCat.get(cat.id) || 0).toFixed(2));
      const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      return { id: cat.id, label: cat.label, limit, spent, pct };
    })
    .filter((item) => item.limit > 0)
    .sort((a, b) => b.pct - a.pct);

  if (budgeted.length === 0) {
    return {
      text: 'Você ainda não definiu tetos orçamentários por categoria. Você pode configurá-los em Configurações → Orçamentos.',
      quickReplies: [
        { label: 'Gastos por categoria', prompt: 'Gastos por categoria' },
        { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
      ],
    };
  }

  const totalLimit = budgeted.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgeted.reduce((s, b) => s + b.spent, 0);
  const exceeded = budgeted.filter((b) => b.spent > b.limit);
  const overallPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

  const bullets = budgeted.slice(0, 6).map((b) => {
    const status = b.spent > b.limit ? 'acima do teto' : b.pct >= 80 ? 'quase no limite' : 'dentro do teto';
    return `${b.label}: ${formatCurrency(b.spent)} / ${formatCurrency(b.limit)} (${b.pct}% • ${status})`;
  });

  return {
    text:
      exceeded.length > 0
        ? `Em ${periodLabel}, ${exceeded.length} ${exceeded.length === 1 ? 'categoria ultrapassou' : 'categorias ultrapassaram'} o teto definido:`
        : `Em ${periodLabel}, todas as suas categorias estão dentro do orçamento!`,
    metrics: [
      { label: 'Uso Global', value: `${overallPct}%`, tone: overallPct > 100 ? 'negative' : overallPct >= 80 ? 'warning' : 'positive' },
      { label: 'Gasto / Teto', value: `${formatCurrency(totalSpent)} / ${formatCurrency(totalLimit)}`, tone: 'neutral' },
      { label: 'Estouradas', value: String(exceeded.length), tone: exceeded.length > 0 ? 'negative' : 'positive' },
    ],
    bullets,
    quickReplies: [
      { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
      { label: 'Resumo do mês', prompt: 'Resumo do mês' },
    ],
  };
}

function handleInstallmentsIntent(ctx: BotContext): BotResponse {
  const report = buildInstallmentsTimeline(ctx.expenses, ctx.selectedYear, ctx.selectedMonth, 12);

  if (!report.hasAnyActiveInstallments) {
    return {
      text: 'Você não possui parcelamentos ativos a partir deste período — excelente liberdade no orçamento!',
      metrics: [
        { label: 'Despesas Fixas/Mês', value: formatCurrency(report.currentMonthFixedTotal), tone: 'neutral' },
        { label: 'Dívida Parcelada', value: formatCurrency(0), tone: 'positive' },
      ],
      quickReplies: [
        { label: 'Simular parcelamento', prompt: 'Posso comprar algo de 1800 em 6x?' },
        { label: 'Resumo do mês', prompt: 'Resumo do mês' },
      ],
    };
  }

  const bullets = report.activeInstallments.slice(0, 5).map(
    (item) =>
      `${item.description}: ${item.currentInstallment}/${item.totalInstallments} (${formatCurrency(item.installmentAmount)}/mês) — termina em ${item.endMonthShort}`
  );

  if (report.nextReliefMonth) {
    bullets.unshift(
      `Próximo alívio em ${report.nextReliefMonth.fullLabel}: libera ${formatCurrency(report.nextReliefMonth.freedAmount)}/mês.`
    );
  }

  return {
    text: `Você tem ${report.activeInstallments.length} ${report.activeInstallments.length === 1 ? 'parcelamento ativo' : 'parcelamentos ativos'}:`,
    metrics: [
      { label: 'Parcelas no Mês', value: formatCurrency(report.currentMonthInstallmentsTotal), tone: 'warning' },
      { label: 'Saldo Devedor Total', value: formatCurrency(report.totalRemainingDebt), tone: 'negative' },
      ...(report.nextReliefMonth
        ? [
            {
              label: `Alívio (${report.nextReliefMonth.monthShortYear})`,
              value: `+${formatCurrency(report.nextReliefMonth.freedAmount)}/mês`,
              tone: 'positive' as const,
            },
          ]
        : []),
    ],
    bullets,
    quickReplies: [
      { label: 'Simular nova compra', prompt: 'Posso comprar um item de 1200 em 6x?' },
      { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
    ],
  };
}

function handleGoalsIntent(): BotResponse {
  const goals = getStoredSavingsGoals();
  if (goals.length === 0) {
    return {
      text: 'Você ainda não criou nenhuma Meta de Economia. Abra a aba Metas para escolher um desafio (como 52 Semanas ou Reserva de R$ 5.000).',
      quickReplies: [
        { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
        { label: 'Resumo do mês', prompt: 'Resumo do mês' },
      ],
    };
  }

  let totalSaved = 0;
  let totalTarget = 0;
  const bullets: string[] = [];

  for (let i = 0; i < goals.length; i += 1) {
    const goal = goals[i];
    const st = getGoalStats(goal);
    totalSaved += st.savedAmount;
    totalTarget += st.targetAmount;
    if (i < 5) {
      const deadlineNote =
        goal.targetDate && !st.isCompleted
          ? ` • prazo ${formatGoalMonthYear(goal.targetDate)}`
          : '';
      bullets.push(
        `${goal.title}: ${formatCurrency(st.savedAmount)} / ${formatCurrency(st.targetAmount)} (${Math.round(st.percentage)}% • faltam ${st.remainingBlocks} depósitos${deadlineNote})`
      );
    }
  }
  if (goals.length > 5) {
    const extra = goals.length - 5;
    bullets.push(`+ ${extra} ${extra === 1 ? 'outra meta' : 'outras metas'} na aba Metas.`);
  }

  const globalPct = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  return {
    text: `Acompanhamento das suas ${goals.length} ${goals.length === 1 ? 'meta de economia' : 'metas de economia'}:`,
    metrics: [
      { label: 'Total Guardado', value: formatCurrency(totalSaved), tone: 'positive' },
      { label: 'Objetivo Total', value: formatCurrency(totalTarget), tone: 'neutral' },
      { label: 'Progresso Geral', value: `${globalPct}%`, tone: 'positive' },
    ],
    bullets,
    quickReplies: [
      { label: 'Resumo do mês', prompt: 'Resumo do mês' },
      { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
    ],
  };
}

function handleSimulationIntent(
  ctx: BotContext,
  sim: { totalAmount: number; installments: number; description?: string }
): BotResponse {
  const existingPlanned = getStoredFuturePurchases();
  const baseDate = ctx.today || new Date();
  const targetIso = getLocalISODate(new Date(ctx.selectedYear, ctx.selectedMonth, Math.min(baseDate.getDate(), 28)));

  const simulatedPurchase = {
    id: '__bot_sim__',
    title: sim.description || 'Compra simulada',
    amount: sim.totalAmount,
    installments: sim.installments,
    targetDate: targetIso,
    category: 'outros',
    account: 'cartao_credito',
    priority: 'medium' as const,
    status: 'planned' as const,
    includeInSimulation: true,
  };

  // Calcula renda base de fallback caso meses futuros não tenham receita fixa lançada
  let fallbackIncome = ctx.currentMonthIncome;
  if (fallbackIncome <= 0) {
    const incomeTxs = ctx.incomes;
    if (incomeTxs.length > 0) {
      const byMonth = new Map<string, number>();
      for (const tx of incomeTxs) {
        const key = tx.date.substring(0, 7);
        byMonth.set(key, (byMonth.get(key) || 0) + (tx.amount || 0));
      }
      const vals = Array.from(byMonth.values());
      fallbackIncome = vals.reduce((a, b) => a + b, 0) / vals.length;
    }
  }

  const horizon = Math.max(6, Math.min(12, sim.installments));
  const points = buildMonthlyForecast({
    transactions: ctx.transactions,
    futurePurchases: [...existingPlanned, simulatedPurchase],
    startMonth: ctx.selectedMonth,
    startYear: ctx.selectedYear,
    horizonMonths: horizon,
    fallbackMonthlyIncome: fallbackIncome,
  });

  const monthlyImpact = Number((sim.totalAmount / Math.max(1, sim.installments)).toFixed(2));
  const affectedPoints = points.slice(0, Math.min(points.length, sim.installments));
  const lowestPoint = affectedPoints.reduce(
    (min, p) => (p.freeBalanceAfterSimulation < min.freeBalanceAfterSimulation ? p : min),
    affectedPoints[0] || points[0]
  );
  const maxCommitment = affectedPoints.reduce((max, p) => Math.max(max, p.commitmentPercentage), 0);

  let verdict: 'comfortable' | 'tight' | 'exceeded' | 'no_income' = 'comfortable';
  let verdictLabel = 'Viável com folga';
  if (fallbackIncome <= 0 && affectedPoints.every((p) => p.projectedIncome <= 0)) {
    verdict = 'no_income';
    verdictLabel = 'Sem renda cadastrada para validar';
  } else if (lowestPoint && lowestPoint.freeBalanceAfterSimulation < 0) {
    verdict = 'exceeded';
    verdictLabel = 'Alto risco — saldo ficaria negativo';
  } else if (maxCommitment > 85) {
    verdict = 'tight';
    verdictLabel = 'Atenção — orçamento ficaria apertado (>85%)';
  }

  const bullets: string[] = [];
  if (verdict === 'exceeded') {
    const suggestedInst = Math.min(24, Math.max(sim.installments + 2, Math.ceil(sim.totalAmount / Math.max(100, fallbackIncome * 0.15))));
    bullets.push(
      `Em ${lowestPoint.fullLabel}, o saldo livre cairia para ${formatCurrency(lowestPoint.freeBalanceAfterSimulation)}.`
    );
    if (suggestedInst > sim.installments) {
      bullets.push(
        `Alternativa: parcelar em ${suggestedInst}x (${formatCurrency(sim.totalAmount / suggestedInst)}/mês) ou aguardar um mês com menos parcelas.`
      );
    }
  } else if (verdict === 'tight') {
    bullets.push(
      `O comprometimento chegaria a ${Math.round(maxCommitment)}% da renda em ${lowestPoint.fullLabel}.`
    );
    bullets.push('Considere reservar uma margem de segurança antes de confirmar.');
  } else if (verdict === 'comfortable') {
    bullets.push(
      `Menor saldo livre previsto nos próximos ${affectedPoints.length} ${affectedPoints.length === 1 ? 'mês' : 'meses'}: ${formatCurrency(lowestPoint.freeBalanceAfterSimulation)} (${lowestPoint.label}).`
    );
    bullets.push(`Comprometimento máximo estimado: ${Math.round(maxCommitment)}% da renda.`);
  } else {
    bullets.push('Cadastre suas receitas mensais para que eu possa calcular a viabilidade exata.');
  }

  return {
    text: `Simulação de ${sim.description ? `"${sim.description}"` : 'compra'} (${formatCurrency(sim.totalAmount)} em ${sim.installments}x de ${formatCurrency(monthlyImpact)}):`,
    simulation: {
      verdict,
      verdictLabel,
      totalAmount: sim.totalAmount,
      installments: sim.installments,
      monthlyImpact,
      lowestFreeBalance: lowestPoint?.freeBalanceAfterSimulation ?? 0,
      lowestBalanceMonthLabel: lowestPoint?.label ?? getPeriodLabel(ctx),
      maxCommitmentPct: Math.round(maxCommitment),
      description: sim.description,
    },
    bullets,
    quickReplies: [
      { label: 'Ver parcelamentos', prompt: 'Como estão meus parcelamentos?' },
      { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
    ],
  };
}

function handleSavingTipsIntent(ctx: BotContext): BotResponse {
  const categoryTotals = buildCategoryTotals(ctx);
  const report = buildInstallmentsTimeline(ctx.expenses, ctx.selectedYear, ctx.selectedMonth, 6);

  const tips: string[] = [];
  let potentialMonthlySaving = 0;

  // 1. Categorias acima do orçamento (ordena pelo maior estouro real)
  const overBudget = categoryTotals
    .filter((c) => c.budget > 0 && c.total > c.budget)
    .sort((a, b) => (b.total - b.budget) - (a.total - a.budget));
  const worstOverBudget = overBudget[0];
  let worstExcess = 0;
  if (worstOverBudget) {
    worstExcess = Number((worstOverBudget.total - worstOverBudget.budget).toFixed(2));
    potentialMonthlySaving += worstExcess;
    tips.push(
      `Reduzir ${worstOverBudget.label} de volta ao teto (${formatCurrency(worstOverBudget.budget)}) já economiza ${formatCurrency(worstExcess)} no mês.`
    );
  }

  // 2. Categoria dominante (>=30% das despesas) — evita dupla contagem com o item 1
  const topCat = categoryTotals[0];
  if (topCat && ctx.currentMonthExpense > 0) {
    const share = Math.round((topCat.total / ctx.currentMonthExpense) * 100);
    if (share >= 30) {
      const cut15 = Number((topCat.total * 0.15).toFixed(2));
      if (!worstOverBudget || worstOverBudget.id !== topCat.id) {
        potentialMonthlySaving += cut15;
      } else if (cut15 > worstExcess) {
        potentialMonthlySaving += Number((cut15 - worstExcess).toFixed(2));
      }
      tips.push(
        `${topCat.label} concentra ${share}% dos seus gastos (${formatCurrency(topCat.total)}). Um corte de 15% libera ${formatCurrency(cut15)}/mês.`
      );
    }
  }

  // 3. Peso de despesas fixas + parcelas
  if (ctx.currentMonthIncome > 0 && report.currentMonthTotalCommitted > 0) {
    const committedPct = Math.round((report.currentMonthTotalCommitted / ctx.currentMonthIncome) * 100);
    if (committedPct > 60) {
      tips.push(
        `Gastos fixos e parcelas comprometem ${committedPct}% da sua renda (${formatCurrency(report.currentMonthTotalCommitted)}). Evite novos parcelamentos até baixar para menos de 50%.`
      );
    }
  }

  // 4. Alívio futuro de parcelas -> redirecionar para metas
  if (report.nextReliefMonth && report.nextReliefMonth.freedAmount > 0) {
    tips.push(
      `Em ${report.nextReliefMonth.fullLabel}, você libera ${formatCurrency(report.nextReliefMonth.freedAmount)}/mês em parcelas encerradas — excelente valor para redirecionar para sua Meta de Economia.`
    );
  }

  // 5. Contas atrasadas (evitar juros/multas)
  const overdueCount = ctx.upcomingBills.filter((b) => b.urgency === 'overdue').length;
  if (overdueCount > 0) {
    tips.push(
      `Priorize quitar ${overdueCount} ${overdueCount === 1 ? 'conta atrasada' : 'contas atrasadas'} para evitar juros e multas desnecessárias.`
    );
  }

  // 6. Regra 50/30/20 se houver poucos dados
  if (tips.length === 0) {
    tips.push('Aplique a regra 50/30/20: 50% essenciais, 30% estilo de vida e 20% reserva/metas.');
    tips.push('Defina tetos em Configurações → Orçamentos para acompanhar alertas automáticos por categoria.');
    tips.push('Antes de parcelar, use "Simular <valor> em <N>x" aqui no chat para ver o impacto nos próximos meses.');
  }

  const savingsRate =
    ctx.currentMonthIncome > 0
      ? Math.round(((ctx.currentMonthIncome - ctx.currentMonthExpense) / ctx.currentMonthIncome) * 100)
      : 0;

  return {
    text: `Analisei seus dados de ${getPeriodLabel(ctx)} e separei estas recomendações personalizadas:`,
    metrics: [
      {
        label: 'Taxa de Poupança',
        value: ctx.currentMonthIncome > 0 ? `${savingsRate}%` : 'Sem receita',
        tone: savingsRate >= 20 ? 'positive' : savingsRate >= 0 ? 'warning' : 'negative',
      },
      ...(potentialMonthlySaving > 0
        ? [
            {
              label: 'Potencial de Economia',
              value: `${formatCurrency(potentialMonthlySaving)}/mês`,
              tone: 'positive' as const,
            },
          ]
        : []),
    ],
    bullets: tips.slice(0, 4),
    quickReplies: [
      { label: 'Ver orçamentos', prompt: 'Como estão meus orçamentos?' },
      { label: 'Ver metas', prompt: 'Como estão minhas metas?' },
      { label: 'Simular compra', prompt: 'Posso comprar algo de 1000 em 5x?' },
    ],
  };
}

function handleHelpIntent(ctx: BotContext): BotResponse {
  const firstName = ctx.userName ? ctx.userName.split(' ')[0] : '';
  return {
    text: `${firstName ? `Olá, ${firstName}! ` : 'Olá! '}Sou seu assistente financeiro 100% local (seus dados não saem do navegador). Veja o que posso fazer por você:`,
    bullets: [
      'Consultas: "Resumo do mês", "Quanto gastei com alimentação?", "Contas a vencer", "Orçamentos" ou "Parcelamentos".',
      'Lançamentos rápidos: "Gastei 45,90 no iFood hoje", "Parcelei 1200 em 6x notebook" ou "Recebi 3500 salário".',
      'Simulações e dicas: "Posso comprar um celular de 2400 em 12x?" ou "Me dê dicas para economizar".',
    ],
    quickReplies: [
      { label: 'Resumo do mês', prompt: 'Resumo do mês' },
      { label: 'Contas a vencer', prompt: 'Quais contas vencem em breve?' },
      { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
      { label: 'Simular 1200 em 6x', prompt: 'Posso comprar algo de 1200 em 6x?' },
    ],
  };
}

/**
 * Processa qualquer mensagem do usuário localmente e retorna uma resposta rica.
 */
export function processFinanceBotMessage(rawInput: string, ctx: BotContext): BotResponse {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return handleHelpIntent(ctx);
  }

  const norm = normalizeBotText(trimmed);

  // 1. Simulação de compra / parcelamento
  const simulation = parseSimulationCommand(trimmed);
  if (simulation) {
    return handleSimulationIntent(ctx, simulation);
  }

  // 2. Comando de lançamento (despesa ou receita)
  const draft = parseTransactionCommand(trimmed, {
    categories: ctx.categories,
    accounts: ctx.accounts,
    transactions: ctx.transactions,
    today: ctx.today,
  });
  if (draft) {
    const typeLabel = draft.type === 'income' ? 'receita' : 'fatura/despesa';
    const catLabel = getCategoryLabel(draft.category);
    return {
      text: `Preparei este lançamento de ${typeLabel} (${catLabel}). Revise e clique em Confirmar para salvar:`,
      draft,
      quickReplies: [{ label: 'Ver resumo do mês', prompt: 'Resumo do mês' }],
    };
  }

  // 3. Saudações / Ajuda
  if (
    /^(?:oi|ola|bom\s+dia|boa\s+tarde|boa\s+noite|e\s+ai|hey|hello|ajuda|help|comandos|menu)\b/.test(norm) ||
    /\b(?:o\s+que\s+voce\s+faz|como\s+funciona|me\s+ajuda)\b/.test(norm)
  ) {
    return handleHelpIntent(ctx);
  }

  // 4. Dicas de economia
  if (/\b(?:dica|dicas|economizar|economia|cortar\s+gastos|poupar|reduzir|melhorar|analisar|conselho|sugestao)\b/.test(norm)) {
    return handleSavingTipsIntent(ctx);
  }

  // 5. Orçamentos / tetos
  if (/\b(?:orcamento|orcamentos|teto|tetos|limite|limites|estourei|estourado)\b/.test(norm)) {
    return handleBudgetsIntent(ctx);
  }

  // 6. Contas a vencer / pendências / atrasadas
  if (/\b(?:vence|vencem|vencimento|vencimentos|atrasada|atrasadas|atraso|pendente|pendentes|pagar|contas\s+a\s+pagar)\b/.test(norm)) {
    return handleBillsIntent(ctx);
  }

  // 7. Parcelamentos / alívio mensal
  if (/\b(?:parcela|parcelas|parcelamento|parcelamentos|alivio|divida|dividas|termina|acabam)\b/.test(norm)) {
    return handleInstallmentsIntent(ctx);
  }

  // 8. Metas de economia
  if (/\b(?:meta|metas|cofrinho|reserva|guardei|poupanca)\b/.test(norm)) {
    return handleGoalsIntent();
  }

  // 9. Receitas / entradas
  if (/\b(?:receita|receitas|salario|salarios|entrada|entradas|quanto\s+recebi|ganhei)\b/.test(norm)) {
    return handleIncomesIntent(ctx);
  }

  // 10. Resumo / saldo / caixa
  if (/\b(?:resumo|saldo|sobra|sobrando|caixa|balanco|visao\s+geral|como\s+estou|situacao)\b/.test(norm)) {
    return handleSummaryIntent(ctx);
  }

  // 11. Gastos / despesas / categorias
  if (/\b(?:gastei|gasto|gastos|despesa|despesas|fatura|faturas|maior|maiores|top|categoria|categorias)\b/.test(norm)) {
    return handleExpensesIntent(ctx, norm);
  }

  // Fallback inteligente: tenta verificar se mencionou uma categoria ou loja existente
  const mentionedCategory = ctx.categories.some((c) => {
    const lbl = normalizeBotText(c.label);
    return lbl.length >= 3 && norm.includes(lbl);
  });
  if (mentionedCategory) {
    return handleExpensesIntent(ctx, norm);
  }

  return {
    text: 'Não entendi exatamente o que você precisa, mas posso consultar seus números, simular compras ou lançar gastos por mensagem!',
    bullets: [
      'Ex.: "Resumo do mês" ou "Quanto gastei com alimentação?"',
      'Ex.: "Gastei 55 no mercado no pix" ou "Recebi 2500 salário"',
      'Ex.: "Posso comprar um monitor de 1500 em 5x?"',
    ],
    quickReplies: [
      { label: 'Resumo do mês', prompt: 'Resumo do mês' },
      { label: 'Contas a vencer', prompt: 'Quais contas vencem em breve?' },
      { label: 'Dicas de economia', prompt: 'Me dê dicas para economizar' },
      { label: 'Ajuda', prompt: 'Ajuda' },
    ],
  };
}
