export interface CompoundInterestResult {
  totalInvested: number;
  totalInterest: number;
  finalAmount: number;
  interestSharePct: number;
}

export function calculateCompoundInterest(
  initialAmount: number,
  monthlyContribution: number,
  annualRatePct: number,
  years: number
): CompoundInterestResult {
  const safeInitial = Math.max(0, Number.isFinite(initialAmount) ? initialAmount : 0);
  const safeMonthly = Math.max(0, Number.isFinite(monthlyContribution) ? monthlyContribution : 0);
  const safeRate = Math.max(0, Number.isFinite(annualRatePct) ? annualRatePct : 0);
  const months = Math.max(1, Math.round(Math.max(0, Number.isFinite(years) ? years : 0) * 12));

  // Taxa mensal equivalente: (1 + r_anual)^(1/12) - 1
  const monthlyRate = safeRate > 0 ? Math.pow(1 + safeRate / 100, 1 / 12) - 1 : 0;

  let balance = safeInitial;
  for (let m = 0; m < months; m++) {
    balance = balance * (1 + monthlyRate) + safeMonthly;
  }

  const totalInvested = safeInitial + safeMonthly * months;
  const totalInterest = Math.max(0, balance - totalInvested);
  const interestSharePct = balance > 0 ? (totalInterest / balance) * 100 : 0;

  return {
    totalInvested,
    totalInterest,
    finalAmount: balance,
    interestSharePct,
  };
}

export interface BudgetSplitResult {
  needs: number;
  wants: number;
  goals: number;
}

export function calculateBudget503020(
  monthlyNetIncome: number,
  needsPct = 50,
  wantsPct = 30,
  goalsPct = 20
): BudgetSplitResult {
  const safeIncome = Math.max(0, Number.isFinite(monthlyNetIncome) ? monthlyNetIncome : 0);
  const sum = needsPct + wantsPct + goalsPct || 100;
  return {
    needs: (safeIncome * needsPct) / sum,
    wants: (safeIncome * wantsPct) / sum,
    goals: (safeIncome * goalsPct) / sum,
  };
}

export type IncomeProfile = 'stable' | 'clt' | 'autonomous';

export interface EmergencyFundResult {
  recommendedMonths: number;
  targetAmount: number;
  monthsToReach: number | null;
}

export function calculateEmergencyFund(
  monthlyEssentialCost: number,
  profile: IncomeProfile,
  monthlySaving: number
): EmergencyFundResult {
  const safeCost = Math.max(0, Number.isFinite(monthlyEssentialCost) ? monthlyEssentialCost : 0);
  const safeSaving = Math.max(0, Number.isFinite(monthlySaving) ? monthlySaving : 0);
  const recommendedMonths = profile === 'stable' ? 4 : profile === 'clt' ? 6 : 10;
  const targetAmount = safeCost * recommendedMonths;
  const monthsToReach =
    targetAmount > 0 && safeSaving > 0 ? Math.ceil(targetAmount / safeSaving) : null;

  return {
    recommendedMonths,
    targetAmount,
    monthsToReach,
  };
}

export interface CashVsInstallmentResult {
  cashPrice: number;
  installmentPrice: number;
  monthlyInstallment: number;
  investedEarnings: number;
  effectiveInstallmentCost: number;
  bestOption: 'cash' | 'installment' | 'tie';
  savingsAmount: number;
}

/**
 * Compara pagar à vista com desconto vs. parcelar sem juros deixando o valor
 * equivalente ao preço à vista aplicado em renda fixa (taxa líquida anual %).
 */
export function calculateCashVsInstallment(
  fullPrice: number,
  cashDiscountPct: number,
  installments: number,
  netAnnualYieldPct: number
): CashVsInstallmentResult {
  const safePrice = Math.max(0, Number.isFinite(fullPrice) ? fullPrice : 0);
  const safeDiscount = Math.max(0, Math.min(90, Number.isFinite(cashDiscountPct) ? cashDiscountPct : 0));
  const safeInstallments = Math.max(2, Math.min(60, Math.round(Number.isFinite(installments) ? installments : 2)));
  const safeYield = Math.max(0, Number.isFinite(netAnnualYieldPct) ? netAnnualYieldPct : 0);

  const cashPrice = Number((safePrice * (1 - safeDiscount / 100)).toFixed(2));
  const monthlyInstallment = safePrice / safeInstallments;
  const monthlyRate = safeYield > 0 ? Math.pow(1 + safeYield / 100, 1 / 12) - 1 : 0;

  // Simula manter o valor do preço cheio aplicado e sacar cada parcela no fim de cada mês
  let remaining = safePrice;
  let totalEarnings = 0;
  for (let m = 0; m < safeInstallments; m++) {
    const interest = remaining * monthlyRate;
    totalEarnings += interest;
    remaining = remaining + interest - monthlyInstallment;
  }

  const effectiveInstallmentCost = Number((safePrice - totalEarnings).toFixed(2));
  const diff = Number((effectiveInstallmentCost - cashPrice).toFixed(2));
  const bestOption = Math.abs(diff) < 0.5 ? 'tie' : diff > 0 ? 'cash' : 'installment';

  return {
    cashPrice,
    installmentPrice: safePrice,
    monthlyInstallment: Number(monthlyInstallment.toFixed(2)),
    investedEarnings: Number(totalEarnings.toFixed(2)),
    effectiveInstallmentCost,
    bestOption,
    savingsAmount: Number(Math.abs(diff).toFixed(2)),
  };
}

export interface PriceFinancingResult {
  monthlyPayment: number;
  totalPaid: number;
  totalInterest: number;
  interestPercentOfPrincipal: number;
}

/**
 * Simulador de parcelamento / financiamento pela Tabela Price (parcelas fixas).
 */
export function calculatePriceFinancing(
  principal: number,
  monthlyRatePct: number,
  months: number
): PriceFinancingResult {
  const safePrincipal = Math.max(0, Number.isFinite(principal) ? principal : 0);
  const safeRate = Math.max(0, Number.isFinite(monthlyRatePct) ? monthlyRatePct : 0) / 100;
  const safeMonths = Math.max(1, Math.min(420, Math.round(Number.isFinite(months) ? months : 1)));

  let monthlyPayment = 0;
  if (safePrincipal > 0) {
    if (safeRate === 0) {
      monthlyPayment = safePrincipal / safeMonths;
    } else {
      const factor = Math.pow(1 + safeRate, safeMonths);
      monthlyPayment = (safePrincipal * (safeRate * factor)) / (factor - 1);
    }
  }

  const totalPaid = monthlyPayment * safeMonths;
  const totalInterest = Math.max(0, totalPaid - safePrincipal);
  const interestPercentOfPrincipal = safePrincipal > 0 ? (totalInterest / safePrincipal) * 100 : 0;

  return {
    monthlyPayment: Number(monthlyPayment.toFixed(2)),
    totalPaid: Number(totalPaid.toFixed(2)),
    totalInterest: Number(totalInterest.toFixed(2)),
    interestPercentOfPrincipal: Number(interestPercentOfPrincipal.toFixed(1)),
  };
}
