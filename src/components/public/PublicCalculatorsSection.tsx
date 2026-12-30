import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CreditCard,
  Landmark,
  PieChart,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  calculateBudget503020,
  calculateCashVsInstallment,
  calculateCompoundInterest,
  calculateEmergencyFund,
  calculatePriceFinancing,
  type IncomeProfile,
} from '../../lib/publicCalculators';
import type { PublicPageSlug } from '../../lib/adsense';

interface PublicCalculatorsSectionProps {
  onNavigate: (page: PublicPageSlug | null, guideSlug?: string | null) => void;
}

type CalculatorTab = 'juros' | '503020' | 'reserva' | 'avista' | 'price';

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 2,
  });
}

export const PublicCalculatorsSection: React.FC<PublicCalculatorsSectionProps> = ({
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<CalculatorTab>('juros');

  // 1. Juros Compostos
  const [initialAmount, setInitialAmount] = useState('1000');
  const [monthlyContribution, setMonthlyContribution] = useState('400');
  const [annualRate, setAnnualRate] = useState('10');
  const [years, setYears] = useState('10');

  // 2. 50/30/20
  const [netIncome, setNetIncome] = useState('4000');

  // 3. Reserva de Emergência
  const [essentialCost, setEssentialCost] = useState('2800');
  const [incomeProfile, setIncomeProfile] = useState<IncomeProfile>('clt');
  const [monthlySaving, setMonthlySaving] = useState('600');

  // 4. À Vista vs. Parcelado
  const [fullPrice, setFullPrice] = useState('3000');
  const [cashDiscountPct, setCashDiscountPct] = useState('8');
  const [installmentsCount, setInstallmentsCount] = useState('10');
  const [netAnnualYieldPct, setNetAnnualYieldPct] = useState('9.5');

  // 5. Financiamento Tabela Price
  const [principalAmount, setPrincipalAmount] = useState('40000');
  const [monthlyRatePct, setMonthlyRatePct] = useState('1.8');
  const [financingMonths, setFinancingMonths] = useState('48');

  const compound = useMemo(
    () =>
      calculateCompoundInterest(
        Number(initialAmount) || 0,
        Number(monthlyContribution) || 0,
        Number(annualRate) || 0,
        Number(years) || 1
      ),
    [initialAmount, monthlyContribution, annualRate, years]
  );

  const split = useMemo(
    () => calculateBudget503020(Number(netIncome) || 0),
    [netIncome]
  );

  const emergency = useMemo(
    () =>
      calculateEmergencyFund(
        Number(essentialCost) || 0,
        incomeProfile,
        Number(monthlySaving) || 0
      ),
    [essentialCost, incomeProfile, monthlySaving]
  );

  const cashVsInst = useMemo(
    () =>
      calculateCashVsInstallment(
        Number(fullPrice) || 0,
        Number(cashDiscountPct) || 0,
        Number(installmentsCount) || 2,
        Number(netAnnualYieldPct) || 0
      ),
    [fullPrice, cashDiscountPct, installmentsCount, netAnnualYieldPct]
  );

  const priceSim = useMemo(
    () =>
      calculatePriceFinancing(
        Number(principalAmount) || 0,
        Number(monthlyRatePct) || 0,
        Number(financingMonths) || 12
      ),
    [principalAmount, monthlyRatePct, financingMonths]
  );

  const investedPct =
    compound.finalAmount > 0
      ? Math.round((compound.totalInvested / compound.finalAmount) * 100)
      : 100;

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200/70 dark:border-[#242730] pb-5 space-y-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          <Calculator className="w-3.5 h-3.5" />
          Ferramentas Gratuitas (Sem Login)
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Calculadoras Financeiras Pessoais
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
          Simule juros compostos, divida sua renda mensal pela regra 50/30/20 ou descubra quanto guardar na sua reserva de emergência — tudo direto no navegador, sem cadastro e sem enviar seus dados para servidores externos.
        </p>
      </div>

      {/* Seletor das 5 Calculadoras */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'juros' as const, label: 'Juros Compostos', icon: TrendingUp },
          { id: '503020' as const, label: 'Regra 50/30/20', icon: PieChart },
          { id: 'reserva' as const, label: 'Reserva de Emergência', icon: ShieldCheck },
          { id: 'avista' as const, label: 'À Vista vs. Parcelado', icon: CreditCard },
          { id: 'price' as const, label: 'Financiamento (Price)', icon: Landmark },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border-(--border-hairline) hover:border-indigo-500/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. JUROS COMPOSTOS */}
      {activeTab === 'juros' && (
        <section className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Aporte inicial (R$)
              </span>
              <input
                type="number"
                min="0"
                step="100"
                value={initialAmount}
                onChange={(e) => setInitialAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Aporte mensal (R$)
              </span>
              <input
                type="number"
                min="0"
                step="50"
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Taxa anual (% a.a.)
              </span>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={annualRate}
                onChange={(e) => setAnnualRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Prazo (anos)
              </span>
              <input
                type="number"
                min="1"
                max="50"
                step="1"
                value={years}
                onChange={(e) => setYears(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Total investido do seu bolso
              </p>
              <p className="text-xl font-bold font-mono-numbers text-zinc-900 dark:text-white mt-1">
                {formatBRL(compound.totalInvested)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Rendimento em juros compostos
              </p>
              <p className="text-xl font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400 mt-1">
                + {formatBRL(compound.totalInterest)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-500/25">
              <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                Montante final estimado
              </p>
              <p className="text-xl font-bold font-mono-numbers text-indigo-900 dark:text-white mt-1">
                {formatBRL(compound.finalAmount)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Aportes ({investedPct}%)</span>
              <span>Juros ({Math.max(0, 100 - investedPct)}%)</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-emerald-500/25 overflow-hidden flex">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-400 transition-[width] duration-300"
                style={{ width: `${investedPct}%` }}
              />
              <div
                className="h-full bg-emerald-500 transition-[width] duration-300"
                style={{ width: `${Math.max(0, 100 - investedPct)}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-xs text-zinc-600 dark:text-zinc-300 space-y-1.5 leading-relaxed">
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">Como interpretar esta simulação</p>
            <p>
              O cálculo utiliza a taxa mensal equivalente <code className="font-mono">(1 + taxa anual)^(1/12) - 1</code> com aportes constantes ao final de cada mês. Para simulações acima de 5 anos, considere usar a taxa real (rentabilidade esperada menos inflação) e lembre-se de que investimentos tributáveis sofrem incidência de Imposto de Renda no resgate.
            </p>
          </div>
        </section>
      )}

      {/* 2. REGRA 50/30/20 */}
      {activeTab === '503020' && (
        <section className="space-y-5">
          <label className="space-y-1.5 block max-w-sm">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
              Sua renda líquida mensal (R$)
            </span>
            <input
              type="number"
              min="0"
              step="100"
              value={netIncome}
              onChange={(e) => setNetIncome(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline) space-y-1">
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                50% • Necessidades Essenciais
              </span>
              <p className="text-xl font-bold font-mono-numbers text-zinc-900 dark:text-white">
                {formatBRL(split.needs)}
              </p>
              <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
                Moradia, mercado básico, luz, água, internet, transporte e saúde.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline) space-y-1">
              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                30% • Estilo de Vida
              </span>
              <p className="text-xl font-bold font-mono-numbers text-zinc-900 dark:text-white">
                {formatBRL(split.wants)}
              </p>
              <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
                Lazer, delivery, restaurantes, streaming, roupas e compras pessoais.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline) space-y-1">
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                20% • Metas e Reserva
              </span>
              <p className="text-xl font-bold font-mono-numbers text-zinc-900 dark:text-white">
                {formatBRL(split.goals)}
              </p>
              <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
                Reserva de emergência, investimentos ou quitação antecipada de dívidas.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            Quer entender como adaptar o método caso o aluguel ultrapasse 50% da sua renda?{' '}
            <a
              href="/guias/metodo-50-30-20"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('guias', 'metodo-50-30-20');
              }}
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Leia o guia completo do Método 50/30/20
            </a>
            .
          </div>
        </section>
      )}

      {/* 3. RESERVA DE EMERGÊNCIA */}
      {activeTab === 'reserva' && (
        <section className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Custo mensal essencial (R$)
              </span>
              <input
                type="number"
                min="0"
                step="100"
                value={essentialCost}
                onChange={(e) => setEssentialCost(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Perfil de renda
              </span>
              <select
                value={incomeProfile}
                onChange={(e) => setIncomeProfile(e.target.value as IncomeProfile)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              >
                <option value="stable">Estável / Servidor (4 meses)</option>
                <option value="clt">CLT / Iniciativa Privada (6 meses)</option>
                <option value="autonomous">Autônomo / MEI / Variável (10 meses)</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Quanto consegue guardar/mês (R$)
              </span>
              <input
                type="number"
                min="0"
                step="50"
                value={monthlySaving}
                onChange={(e) => setMonthlySaving(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-500/25">
              <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                Meta recomendada ({emergency.recommendedMonths} meses)
              </p>
              <p className="text-xl font-bold font-mono-numbers text-indigo-900 dark:text-white mt-1">
                {formatBRL(emergency.targetAmount)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Primeiro marco (1 mês coberto)
              </p>
              <p className="text-xl font-bold font-mono-numbers text-zinc-900 dark:text-white mt-1">
                {formatBRL(Number(essentialCost) || 0)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Tempo estimado sem considerar juros
              </p>
              <p className="text-xl font-bold font-mono-numbers text-emerald-600 dark:text-emerald-400 mt-1">
                {emergency.monthsToReach ? `${emergency.monthsToReach} meses` : '—'}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            Para entender onde deixar esse valor com liquidez diária e segurança, confira o{' '}
            <a
              href="/guias/reserva-de-emergencia"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('guias', 'reserva-de-emergencia');
              }}
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Guia Completo de Reserva de Emergência
            </a>
            .
          </div>
        </section>
      )}

      {/* 4. À VISTA VS. PARCELADO */}
      {activeTab === 'avista' && (
        <section className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Preço parcelado (R$)
              </span>
              <input
                type="number"
                min="0"
                step="50"
                value={fullPrice}
                onChange={(e) => setFullPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Desconto à vista (%)
              </span>
              <input
                type="number"
                min="0"
                max="80"
                step="0.5"
                value={cashDiscountPct}
                onChange={(e) => setCashDiscountPct(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Nº de parcelas sem juros
              </span>
              <input
                type="number"
                min="2"
                max="48"
                step="1"
                value={installmentsCount}
                onChange={(e) => setInstallmentsCount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Rendimento líquido (% a.a.)
              </span>
              <input
                type="number"
                min="0"
                max="40"
                step="0.5"
                value={netAnnualYieldPct}
                onChange={(e) => setNetAnnualYieldPct(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Preço à vista (PIX)
              </p>
              <p className="text-xl font-bold font-mono-numbers text-zinc-900 dark:text-white mt-1">
                {formatBRL(cashVsInst.cashPrice)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Parcelado efetivo (descontando rendimento)
              </p>
              <p className="text-xl font-bold font-mono-numbers text-zinc-900 dark:text-white mt-1">
                {formatBRL(cashVsInst.effectiveInstallmentCost)}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 font-mono-numbers">
                {installmentsCount}x de {formatBRL(cashVsInst.monthlyInstallment)} · rende +{formatBRL(cashVsInst.investedEarnings)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-500/25">
              <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                Melhor decisão matemática
              </p>
              <p className="text-lg font-bold text-indigo-900 dark:text-white mt-1">
                {cashVsInst.bestOption === 'cash'
                  ? 'Pagar à vista'
                  : cashVsInst.bestOption === 'installment'
                    ? 'Parcelar e investir'
                    : 'Empate técnico'}
              </p>
              {cashVsInst.savingsAmount > 0 && (
                <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 font-mono-numbers mt-0.5">
                  Economia estimada de {formatBRL(cashVsInst.savingsAmount)}
                </p>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            Entenda todos os detalhes desta comparação no{' '}
            <a
              href="/guias/a-vista-vs-parcelado"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('guias', 'a-vista-vs-parcelado');
              }}
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Guia À Vista vs. Parcelado
            </a>
            .
          </div>
        </section>
      )}

      {/* 5. FINANCIAMENTO TABELA PRICE */}
      {activeTab === 'price' && (
        <section className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Valor financiado (R$)
              </span>
              <input
                type="number"
                min="0"
                step="500"
                value={principalAmount}
                onChange={(e) => setPrincipalAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Taxa de juros (% ao mês)
              </span>
              <input
                type="number"
                min="0"
                max="20"
                step="0.1"
                value={monthlyRatePct}
                onChange={(e) => setMonthlyRatePct(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 block">
                Prazo (meses)
              </span>
              <input
                type="number"
                min="1"
                max="360"
                step="6"
                value={financingMonths}
                onChange={(e) => setFinancingMonths(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-(--border-hairline) bg-(--surface-subtle) text-sm font-mono-numbers text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/25"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-500/25">
              <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                Parcela mensal fixa (Price)
              </p>
              <p className="text-xl font-bold font-mono-numbers text-indigo-900 dark:text-white mt-1">
                {formatBRL(priceSim.monthlyPayment)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Total pago ao final
              </p>
              <p className="text-xl font-bold font-mono-numbers text-zinc-900 dark:text-white mt-1">
                {formatBRL(priceSim.totalPaid)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Total pago só em juros
              </p>
              <p className="text-xl font-bold font-mono-numbers text-rose-600 dark:text-rose-400 mt-1">
                {formatBRL(priceSim.totalInterest)}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 font-mono-numbers">
                +{priceSim.interestPercentOfPrincipal}% sobre o valor financiado
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            Saiba como reduzir esses juros antecipando parcelas no{' '}
            <a
              href="/guias/simular-financiamento-price"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('guias', 'simular-financiamento-price');
              }}
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Guia de Financiamento e Tabela Price
            </a>
            .
          </div>
        </section>
      )}

      {/* Rodapé educacional */}
      <div className="pt-4 border-t border-zinc-200/70 dark:border-[#242730] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Estes cálculos têm finalidade educativa e não constituem recomendação individual de investimento.
        </p>
        <a
          href="/guias"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('guias');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Explorar todos os guias
        </a>
      </div>
    </div>
  );
};
