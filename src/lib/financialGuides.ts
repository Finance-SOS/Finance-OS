import { EXTRA_FINANCIAL_GUIDES } from './financialGuidesExtra';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: string;
}

export interface FinancialGuide {
  slug: string;
  category: 'Orçamento' | 'Reserva' | 'Cartão & Faturas' | 'Investimentos' | 'Metas';
  title: string;
  summary: string;
  readTimeMinutes: number;
  updatedAt: string;
  sections: GuideSection[];
  keyTakeaways: string[];
}

const CORE_FINANCIAL_GUIDES: FinancialGuide[] = [
  {
    slug: 'metodo-50-30-20',
    category: 'Orçamento',
    title: 'Método 50/30/20 na prática: como dividir sua renda mensal sem complicação',
    summary:
      'Entenda como distribuir sua renda líquida entre necessidades essenciais, estilo de vida e metas financeiras, com exemplos reais em reais e adaptações para quem ganha menos ou paga aluguel alto.',
    readTimeMinutes: 5,
    updatedAt: '2026-12-20',
    sections: [
      {
        heading: 'O que é a regra 50/30/20 e por que ela funciona',
        paragraphs: [
          'A regra 50/30/20 é um modelo simples de distribuição da renda líquida mensal — aquilo que efetivamente cai na sua conta após descontos em folha como INSS e Imposto de Renda. Em vez de categorizar dezenas de centavos em planilhas intermináveis, você organiza seu mês em apenas três grandes blocos.',
          'O segredo do método está na clareza imediata: assim que o salário ou receita entra, você já sabe o teto máximo para cada área da sua vida financeira, evitando que gastos impulsivos comprometam contas obrigatórias ou zerem sua capacidade de poupar.',
        ],
        bullets: [
          '50% para Necessidades Essenciais: moradia, condomínio, água, luz, internet, supermercado básico, transporte para o trabalho e saúde.',
          '30% para Estilo de Vida e Desejos: restaurantes, delivery, streaming, lazer, viagens, roupas não essenciais e hobbies.',
          '20% para Metas, Reserva e Quitação de Dívidas: reserva de emergência, investimentos de longo prazo, amortização de financiamentos ou projetos pessoais.',
        ],
      },
      {
        heading: 'Exemplo prático com uma renda líquida de R$ 4.000',
        paragraphs: [
          'Imagine alguém que recebe R$ 4.000 líquidos por mês. Aplicando o método diretamente, o orçamento fica dividido em R$ 2.000 para custos essenciais, R$ 1.200 para lazer e estilo de vida, e R$ 800 destinados à reserva de emergência ou investimentos.',
          'O erro mais comum é colocar compras parceladas de lazer (como um celular novo ou roupas) dentro do bloco de necessidades. Se o gasto não compromete sua sobrevivência ou capacidade de trabalhar caso seja cortado, ele pertence aos 30%.',
        ],
        callout:
          'Dica prática: separe os 20% das suas metas logo no dia em que o dinheiro cai na conta ("pague-se primeiro"), em vez de esperar para ver se sobra algo no fim do mês.',
      },
      {
        heading: 'Como adaptar quando os custos essenciais passam de 50%',
        paragraphs: [
          'Em grandes capitais brasileiras, aluguel, alimentação e transporte facilmente consomem 60% ou 65% da renda de quem está começando a carreira. Nesse cenário, abandonar o método é o pior caminho — basta ajustar as proporções temporariamente para 65/25/10 ou 70/20/10.',
          'O objetivo principal é manter o hábito mensal de separar uma fração fixa para o futuro, mesmo que comece em 5% ou 10%, enquanto você busca aumentar a renda ou renegociar contratos fixos.',
        ],
      },
    ],
    keyTakeaways: [
      'Sempre calcule os percentuais sobre a renda líquida, nunca sobre o salário bruto.',
      'Diferencie despesas obrigatórias de despesas recorrentes de conforto (como assinaturas de streaming).',
      'Adapte para 60/25/15 ou 70/20/10 se o custo de moradia for elevado, mas não zere o bloco de metas.',
    ],
  },
  {
    slug: 'reserva-de-emergencia',
    category: 'Reserva',
    title: 'Reserva de emergência: quanto guardar, onde deixar e como montar do zero',
    summary:
      'Descubra como calcular o tamanho exato da sua reserva conforme seu tipo de renda (CLT, servidor ou autônomo), quais características o investimento precisa ter e como atingir o primeiro marco sem desanimar.',
    readTimeMinutes: 6,
    updatedAt: '2026-12-20',
    sections: [
      {
        heading: 'Por que a reserva vem antes de qualquer investimento de risco',
        paragraphs: [
          'A reserva de emergência é o colchão financeiro que protege você contra imprevistos inevitáveis: perda de emprego, queda brusca de faturamento, despesas médicas fora do plano ou conserto urgente de carro ou moradia.',
          'Sem ela, qualquer susto obriga você a recorrer ao cheque especial, rotativo do cartão de crédito ou empréstimo pessoal — modalidades cujos juros anuais frequentemente ultrapassam 100% ao ano e destroem meses de planejamento.',
        ],
      },
      {
        heading: 'Quantos meses de custo essencial você precisa',
        paragraphs: [
          'A conta não deve ser feita sobre o seu salário total, mas sim sobre o seu custo de vida essencial mensal — o valor mínimo necessário para pagar moradia, alimentação, contas básicas e saúde em um período de aperto.',
        ],
        bullets: [
          'Servidor público ou emprego com alta estabilidade: 3 a 6 meses do custo essencial.',
          'Profissional CLT na iniciativa privada: 6 meses do custo essencial.',
          'Autônomo, MEI, freelancer ou empreendedor com renda variável: 9 a 12 meses do custo essencial.',
        ],
        callout:
          'Exemplo: se você ganha R$ 5.000, mas seu custo essencial enxuto é R$ 3.200, uma reserva de 6 meses corresponde a R$ 19.200 — e não R$ 30.000.',
      },
      {
        heading: 'Onde deixar o dinheiro da reserva com segurança',
        paragraphs: [
          'Reserva de emergência não serve para buscar rentabilidade máxima. Ela precisa cumprir dois critérios inegociáveis: liquidez imediata (ou D+0 / D+1 útil) e baixíssimo risco de perda de principal.',
          'No Brasil, as opções mais utilizadas são o Tesouro Selic e CDBs de liquidez diária que paguem pelo menos 100% do CDI em instituições sólidas cobertas pelo FGC (Fundo Garantidor de Créditos). Evite deixar a reserva em ações, fundos imobiliários ou criptomoedas, pois você pode precisar do dinheiro exatamente em um mês de queda.',
        ],
      },
    ],
    keyTakeaways: [
      'Baseie o cálculo no seu custo mensal essencial, não na renda bruta.',
      'Priorize liquidez diária e segurança acima de rentabilidade extra.',
      'Divida a meta em marcos menores: primeiro 1 mês de custo fixo, depois 3 meses, até completar o alvo.',
    ],
  },
  {
    slug: 'organizar-faturas-parceladas',
    category: 'Cartão & Faturas',
    title: 'Faturas parceladas e cartão de crédito: como evitar o efeito bola de neve',
    summary:
      'Entenda por que pequenas parcelas acumuladas drenam seu fluxo de caixa futuro e aprenda um método objetivo para enxergar o comprometimento dos próximos 6 a 12 meses antes de parcelar novas compras.',
    readTimeMinutes: 5,
    updatedAt: '2026-12-20',
    sections: [
      {
        heading: 'A armadilha silenciosa das parcelas pequenas',
        paragraphs: [
          'Uma parcela de R$ 120 em 10 vezes parece inofensiva isoladamente. O problema acontece quando você acumula sete ou oito compras parecidas em meses diferentes: sem perceber, R$ 900 ou R$ 1.200 da sua renda já nascem comprometidos antes mesmo de o mês começar.',
          'Esse fenômeno reduz drasticamente sua margem de manobra. Quando surge um gasto inesperado (como IPVA, material escolar ou manutenção), não há folga no mês e o cartão vira a única saída — alimentando o ciclo.',
        ],
      },
      {
        heading: 'Regra do teto de comprometimento futuro',
        paragraphs: [
          'Antes de aprovar qualquer nova compra parcelada, some todas as parcelas que ainda vão cair no próximo mês e nos próximos 6 meses. Uma referência saudável é manter o total de parcelas mensais abaixo de 20% a 25% da sua renda líquida.',
          'Outro hábito fundamental é verificar sempre o mês de encerramento de cada parcelamento. Saber exatamente quando uma fatura pesada termina ajuda você a planejar novas compras apenas depois que a parcela anterior liberar espaço no orçamento.',
        ],
        bullets: [
          'Nunca parcele despesas recorrentes de consumo mensal (como supermercado ou combustível).',
          'Prefira concentrar o vencimento do cartão entre 3 e 5 dias após o recebimento do salário.',
          'Se houver desconto real à vista (acima de 5% a 8%) e você tiver o valor fora da reserva de emergência, pagar à vista costuma ser financeiramente superior.',
        ],
      },
      {
        heading: 'Fatura que fecha em um mês e vence no outro',
        paragraphs: [
          'Muitas pessoas se confundem ao registrar gastos feitos em dezembro que só serão pagos na fatura de janeiro. Para evitar distorções no seu caixa real, decida um critério consistente: se você controla pelo fluxo de caixa (quando o dinheiro sai da conta), lance ou adie o pagamento para o mês de vencimento da fatura.',
        ],
        callout:
          'Regra de ouro: nunca pague apenas o valor mínimo da fatura. Se perceber que não conseguirá quitar o total, corte novos parcelamentos imediatamente e negocie uma taxa menor antes do vencimento.',
      },
    ],
    keyTakeaways: [
      'Acompanhe sempre o valor restante total de cada compra parcelada, não só a parcela isolada.',
      'Mantenha o total de parcelas mensais abaixo de 25% da sua renda líquida.',
      'Alinhe a data de vencimento da fatura com o dia em que sua receita principal cai na conta.',
    ],
  },
  {
    slug: 'gastos-fixos-vs-variaveis',
    category: 'Orçamento',
    title: 'Gastos fixos vs. variáveis: onde realmente estão os vazamentos do orçamento',
    summary:
      'Aprenda a auditar assinaturas esquecidas, tarifas recorrentes e pequenos gastos variáveis repetitivos que somam milhares de reais ao longo do ano.',
    readTimeMinutes: 4,
    updatedAt: '2026-12-20',
    sections: [
      {
        heading: 'A diferença entre gasto fixo obrigatório e fixo opcional',
        paragraphs: [
          'Nem todo gasto que se repete todo mês é realmente obrigatório. Aluguel, energia elétrica e plano de saúde são fixos essenciais. Já cinco serviços de streaming simultâneos, clubes de assinatura pouco usados e planos de celular superdimensionados são fixos opcionais — e costumam ser os mais fáceis de otimizar sem perder qualidade de vida.',
        ],
      },
      {
        heading: 'O impacto anual dos vazamentos silenciosos',
        paragraphs: [
          'Um conjunto de assinaturas e taxas de R$ 180 por mês parece pequeno no dia a dia, mas representa R$ 2.160 em um ano. Da mesma forma, pedidos frequentes de delivery por falta de planejamento alimentar podem facilmente ultrapassar o valor da compra de supermercado do mês inteiro.',
        ],
        bullets: [
          'Faça uma revisão trimestral de todas as cobranças recorrentes no cartão e no débito automático.',
          'Cancele assinaturas que você não utilizou nos últimos 30 dias — sempre é possível reativar depois.',
          'Defina um limite mensal claro por categoria variável (ex.: Alimentação fora, Lazer, Transporte por aplicativo).',
        ],
      },
      {
        heading: 'Como controlar sem virar refém da planilha',
        paragraphs: [
          'Em vez de tentar cortar tudo a zero (o que gera frustração e abandono rápido), escolha as 3 categorias que mais pesam no seu extrato e defina um teto mensal realista para cada uma. Reduzir 15% nas três maiores categorias traz muito mais resultado do que cortar o cafezinho.',
        ],
      },
    ],
    keyTakeaways: [
      'Revise assinaturas e cobranças recorrentes a cada 90 dias.',
      'Multiplique qualquer gasto recorrente por 12 para enxergar o custo anual real.',
      'Concentre o esforço de economia nas 3 maiores categorias do seu orçamento.',
    ],
  },
  {
    slug: 'juros-compostos-na-pratica',
    category: 'Investimentos',
    title: 'Juros compostos explicados: por que o tempo vale mais do que grandes aportes',
    summary:
      'Veja como os juros sobre juros aceleram o crescimento do patrimônio ao longo dos anos, com simulações claras e a importância de considerar a inflação no planejamento.',
    readTimeMinutes: 5,
    updatedAt: '2026-12-20',
    sections: [
      {
        heading: 'A diferença entre juros simples e juros compostos',
        paragraphs: [
          'Nos juros simples, o rendimento incide sempre sobre o capital inicial. Nos juros compostos, cada rendimento obtido passa a fazer parte da base de cálculo do período seguinte — criando um crescimento exponencial com o passar dos anos.',
          'Nos primeiros meses, a curva parece quase linear e pouco empolgante. É justamente por isso que muitas pessoas desistem cedo demais, antes de atingir o ponto em que os rendimentos mensais passam a superar o valor dos próprios aportes.',
        ],
      },
      {
        heading: 'Comparação real: começar cedo vs. aportar mais tarde',
        paragraphs: [
          'Considere uma taxa líquida hipotética de 10% ao ano. Quem investe R$ 400 por mês durante 20 anos aporta R$ 96.000 do próprio bolso e pode acumular cerca de R$ 287.000 — quase dois terços do total vêm apenas dos juros compostos.',
          'Já quem espera 10 anos para começar e tenta compensar investindo o dobro (R$ 800 por mês por 10 anos) aporta os mesmos R$ 96.000, mas termina com cerca de R$ 159.000. O tempo perdido custou mais de R$ 128.000 em rendimentos.',
        ],
        callout:
          'Atenção à inflação: para projeções de longo prazo (acima de 5 anos), use uma taxa real (descontando a inflação esperada) para saber o poder de compra verdadeiro do valor futuro.',
      },
      {
        heading: 'Juros compostos também jogam contra você nas dívidas',
        paragraphs: [
          'A mesma matemática que constrói patrimônio multiplica dívidas caras em velocidade assustadora. Quitar uma dívida que cobra 8% ao mês equivale a conseguir um investimento garantido de 8% ao mês livre de imposto — algo inexistente no mercado financeiro.',
        ],
      },
    ],
    keyTakeaways: [
      'Constância mensal e horizonte longo vencem aportes esporádicos altos.',
      'Quite dívidas de juros altos antes de buscar rentabilidade em investimentos.',
      'Use nossa Calculadora de Juros Compostos gratuita para simular diferentes prazos e aportes.',
    ],
  },
  {
    slug: 'metas-financeiras-realistas',
    category: 'Metas',
    title: 'Como definir metas financeiras que você realmente consegue cumprir no ano',
    summary:
      'Transforme desejos genéricos ("economizar mais") em metas mensuráveis com prazo, valor mensal claro e acompanhamento visual sem abrir mão de viver bem hoje.',
    readTimeMinutes: 4,
    updatedAt: '2026-12-20',
    sections: [
      {
        heading: 'Por que metas vagas falham logo em fevereiro',
        paragraphs: [
          'Objetivos como "juntar dinheiro" ou "gastar menos" não oferecem um critério objetivo para decisões do dia a dia. Sem um valor definido e uma data alvo, qualquer gasto imediato parece mais urgente do que um plano abstrato.',
        ],
      },
      {
        heading: 'A estrutura em 4 passos para uma meta executável',
        paragraphs: [
          'Toda meta financeira eficaz cabe em uma única frase com quatro elementos: o que é, quanto custa, até quando você precisa do valor e quanto isso exige por mês.',
        ],
        bullets: [
          'Defina o valor exato: ex.: "Viagem de férias — R$ 4.800".',
          'Escolha a data alvo: ex.: "Em 12 meses".',
          'Divida em parcela mensal fixa: R$ 4.800 ÷ 12 = R$ 400/mês.',
          'Valide no seu orçamento: esse valor cabe dentro dos seus 20% de metas sem apertar contas essenciais?',
        ],
      },
      {
        heading: 'Priorize no máximo 3 metas simultâneas',
        paragraphs: [
          'Dividir sua capacidade de poupança em oito metas diferentes faz todas avançarem devagar demais e reduz a motivação. Escolha uma meta de curto prazo (até 1 ano), uma de médio prazo (1 a 3 anos) e uma de longo prazo (aposentadoria ou independência financeira).',
        ],
      },
    ],
    keyTakeaways: [
      'Converta sempre a meta total em um compromisso mensal concreto.',
      'Mantenha no máximo 3 metas ativas ao mesmo tempo para manter foco e ritmo.',
      'Revise o progresso uma vez por mês e celebre marcos de 25%, 50% e 75%.',
    ],
  },
];

export const FINANCIAL_GUIDES: FinancialGuide[] = [
  ...CORE_FINANCIAL_GUIDES,
  ...EXTRA_FINANCIAL_GUIDES,
];

export function getGuideBySlug(slug: string | null): FinancialGuide | null {
  if (!slug) return null;
  return FINANCIAL_GUIDES.find((g) => g.slug === slug) ?? null;
}
