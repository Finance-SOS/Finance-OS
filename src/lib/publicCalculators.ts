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
