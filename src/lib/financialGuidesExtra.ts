import type { FinancialGuide } from './financialGuides';

export const EXTRA_FINANCIAL_GUIDES: FinancialGuide[] = [
  {
    slug: 'tesouro-selic-cdb-poupanca',
    category: 'Investimentos',
    title: 'Tesouro Selic, CDB 100% CDI ou Poupança: onde rende mais e qual escolher',
    summary:
      'Compare rendimento líquido, liquidez diária, imposto de renda e proteção do FGC entre as três aplicações mais populares do Brasil para guardar sua reserva ou objetivos de curto prazo.',
    readTimeMinutes: 6,
    updatedAt: '2026-12-30',
    sections: [
      {
        heading: 'Por que a Poupança quase sempre perde para opções igualmente seguras',
        paragraphs: [
          'A Caderneta de Poupança ainda concentra bilhões de reais no Brasil pela simplicidade e isenção de Imposto de Renda. Porém, quando a taxa Selic está acima de 8,5% ao ano, a poupança rende apenas 0,5% ao mês mais a Taxa Referencial (TR) — o que gira em torno de 6,17% + TR ao ano.',
          'Além do rendimento menor, a poupança possui a regra do aniversário: se você resgatar o dinheiro um dia antes de completar 30 dias do depósito, perde todo o rendimento daquele mês. Já o Tesouro Selic e CDBs de liquidez diária rendem todos os dias úteis.',
        ],
      },
      {
        heading: 'Comparativo direto: Tesouro Selic vs. CDB 100% do CDI vs. Poupança',
        paragraphs: [
          'Tanto o Tesouro Selic quanto um CDB de liquidez diária a 100% do CDI seguem a tabela regressiva de Imposto de Renda sobre o lucro (22,5% até 180 dias; 20% até 360 dias; 17,5% até 720 dias; 15% acima de 720 dias). Mesmo descontando o IR máximo de 22,5%, ambos superam a poupança com folga em cenários de juros altos.',
        ],
        bullets: [
          'Tesouro Selic: garantido pelo Tesouro Nacional (menor risco de crédito do país), isento de taxa de custódia da B3 até R$ 10.000 investidos, liquidez em D+0 ou D+1 útil.',
          'CDB 100% CDI com liquidez diária: emitido por bancos, protegido pelo FGC até R$ 250 mil por CPF e instituição, resgate imediato em muitos bancos digitais.',
          'Poupança: isenta de IR e IOF, mas com rendimento fixado abaixo do CDI e perda de rentabilidade se resgatada antes da data de aniversário.',
        ],
        callout:
          'Exemplo com R$ 10.000 por 1 ano (Selic hipotética de 10,5% a.a.): na Poupança você terminaria com cerca de R$ 10.650; em um CDB 100% CDI já descontando 20% de IR, ficaria próximo de R$ 10.830 — quase R$ 180 a mais sem assumir risco extra.',
      },
      {
        heading: 'Qual escolher para cada objetivo',
        paragraphs: [
          'Para a parcela de uso imediato da sua reserva de emergência (o dinheiro que você pode precisar em um sábado à noite), um CDB 100% do CDI com resgate instantâneo em um banco sólido é extremamente prático. Para o restante da reserva e metas de 1 a 3 anos, o Tesouro Selic oferece segurança soberana e transparência total.',
        ],
      },
    ],
    keyTakeaways: [
      'A Poupança só rende na data de aniversário; CDB de liquidez diária e Tesouro Selic rendem todo dia útil.',
      'Mesmo com Imposto de Renda, 100% do CDI supera a poupança com segurança equivalente.',
      'Evite CDBs sem liquidez diária para a reserva de emergência — verifique sempre o prazo de resgate antes de aplicar.',
    ],
  },
  {
    slug: 'bola-de-neve-vs-avalanche',
    category: 'Cartão & Faturas',
    title: 'Como quitar dívidas mais rápido: Método Bola de Neve vs. Método Avalanche',
    summary:
      'Conheça as duas estratégias mais eficientes do mundo para sair do vermelho de forma organizada, saiba qual economiza mais juros e qual ajuda a manter a disciplina até a última parcela.',
    readTimeMinutes: 6,
    updatedAt: '2026-12-30',
    sections: [
      {
        heading: 'O primeiro passo obrigatório antes de escolher o método',
        paragraphs: [
          'Nenhum método funciona no escuro. Antes de pagar qualquer valor extra, liste todas as suas dívidas em aberto com quatro informações: credor, saldo devedor atual, valor da parcela mínima mensal e taxa de juros mensal (CET — Custo Efetivo Total).',
          'Em seguida, defina quanto do seu orçamento mensal pode ser direcionado para acelerar a quitação — além do pagamento mínimo de todas as contas para evitar novas multas.',
        ],
      },
      {
        heading: 'Método Avalanche: o caminho matematicamente mais barato',
        paragraphs: [
          'No Método Avalanche, você ordena suas dívidas da maior taxa de juros para a menor (por exemplo: rotativo do cartão de crédito e cheque especial primeiro; depois empréstimo pessoal; por último financiamentos com juros menores).',
          'Todo valor extra disponível vai para a dívida com o maior juro até zerá-la. Depois, você soma o valor que pagava nela ao pagamento da segunda dívida mais cara. É a estratégia que gera a maior economia real em reais.',
        ],
        bullets: [
          'Ideal para quem tem dívidas com taxas muito diferentes (ex.: 14% ao mês no cartão vs. 1,8% ao mês em um consignado).',
          'Reduz o tempo total de endividamento e o custo total pago ao banco.',
        ],
      },
      {
        heading: 'Método Bola de Neve: foco em vitórias rápidas e motivação',
        paragraphs: [
          'No Método Bola de Neve, você ignora temporariamente os juros e ordena as dívidas do menor saldo devedor para o maior. Ao eliminar uma dívida pequena de R$ 400 ou R$ 700 logo no primeiro mês, você reduz o número de boletos e ganha fôlego psicológico para continuar.',
        ],
        callout:
          'Qual escolher? Se você já tentou quitar dívidas antes e desistiu no meio do caminho, comece eliminando 1 ou 2 dívidas bem pequenas (Bola de Neve) e depois migre para a maior taxa de juros (Avalanche).',
      },
    ],
    keyTakeaways: [
      'Sempre pague o mínimo de todas as obrigações essenciais e concentre o dinheiro extra em uma única dívida alvo por vez.',
      'Avalanche economiza mais dinheiro em juros; Bola de Neve gera alívio rápido e menos boletos.',
      'Nunca faça novas parcelas enquanto estiver em plano ativo de quitação.',
    ],
  },
  {
    slug: 'a-vista-vs-parcelado',
    category: 'Cartão & Faturas',
    title: 'Comprar à vista com desconto ou parcelar sem juros? A matemática exata',
    summary:
      'Aprenda a comparar o desconto à vista com o rendimento do dinheiro aplicado no CDI para decidir objetivamente quando vale pagar no PIX e quando o parcelamento sem juros é mais vantajoso.',
    readTimeMinutes: 5,
    updatedAt: '2026-12-30',
    sections: [
      {
        heading: 'O mito do "sem juros" quando existe desconto no PIX',
        paragraphs: [
          'Sempre que uma loja oferece 8% ou 10% de desconto para pagamento à vista no PIX, o parcelamento "sem juros" na verdade embute juros implícitos no preço cheio. Você está pagando mais caro pelo prazo.',
          'Por outro lado, se a loja oferece exatamente o mesmo preço à vista e em 10x sem juros — e você já tem o valor total disponível — deixar o dinheiro rendendo em um CDB de liquidez diária enquanto paga as parcelas mês a mês gera um ganho líquido real.',
        ],
      },
      {
        heading: 'Regra rápida para decidir na hora da compra',
        paragraphs: [
          'Considerando uma taxa líquida aproximada de 0,75% a 0,85% ao mês em renda fixa conservadora, o ganho financeiro de parcelar em 10x sem juros equivale a algo próximo de 3,5% a 4,5% sobre o valor total (pois o saldo aplicado diminui a cada parcela paga).',
        ],
        bullets: [
          'Desconto à vista acima de 5% em compras até 10x: pagar à vista quase sempre vence com folga (se você tiver o dinheiro fora da reserva de emergência).',
          'Desconto de 0% (mesmo preço à vista ou parcelado): parcelar e manter o valor aplicado rende dinheiro extra, desde que você não perca o controle das faturas.',
          'Se parcelar vai comprometer mais de 25% da sua renda mensal futura: prefira juntar antes ou negociar desconto à vista.',
        ],
        callout:
          'Exemplo: um notebook de R$ 3.000 em 10x de R$ 300 ou R$ 2.700 à vista (10% de desconto). Mesmo aplicando R$ 2.700 a 10% ao ano e sacando R$ 300 por mês, você não chegaria perto de recuperar os R$ 300 de desconto — pagar à vista economiza mais de R$ 180 líquidos.',
      },
      {
        heading: 'O fator comportamental também entra na conta',
        paragraphs: [
          'A matemática do parcelamento só funciona se o dinheiro realmente ficar guardado e rendendo. Se o valor "livre" na conta corrente acaba sendo gasto em outras compras por impulso, o desconto à vista protege você duas vezes: no bolso e na disciplina.',
        ],
      },
    ],
    keyTakeaways: [
      'Sempre pergunte se há desconto no PIX antes de parcelar — acima de 5% em até 10x, o pagamento à vista costuma vencer.',
      'Use nossa calculadora gratuita de À Vista vs. Parcelado para comparar o desconto exato com o rendimento do CDI.',
      'Nunca use sua reserva de emergência para aproveitar um desconto à vista em compras não urgentes.',
    ],
  },
  {
    slug: 'financas-para-casal',
    category: 'Orçamento',
    title: 'Finanças em casal: 3 modelos justos para dividir contas sem desgaste',
    summary:
      'Veja como organizar despesas compartilhadas e individuais quando os salários são diferentes, escolhendo entre divisão 50/50, proporcional à renda ou conta conjunta transparente.',
    readTimeMinutes: 5,
    updatedAt: '2026-12-30',
    sections: [
      {
        heading: 'Por que a divisão 50/50 pode ser injusta quando há diferença salarial',
        paragraphs: [
          'Dividir todas as contas exatamente ao meio funciona bem quando o casal ganha valores parecidos. Mas imagine uma pessoa que ganha R$ 3.000 e outra que ganha R$ 7.000 dividindo R$ 4.000 de despesas da casa: R$ 2.000 representam 67% da renda de quem ganha menos, mas apenas 29% de quem ganha mais.',
          'Com o tempo, esse desequilíbrio impede um dos dois de poupar ou ter lazer individual, gerando ressentimento silencioso.',
        ],
      },
      {
        heading: 'Os 3 modelos mais usados por casais organizados',
        paragraphs: [
          'Não existe modelo único perfeito — o melhor formato é aquele combinado abertamente e revisado sempre que a renda de alguém muda.',
        ],
        bullets: [
          'Modelo Proporcional à Renda: cada um contribui com o mesmo percentual do seu salário para as contas da casa. No exemplo acima (renda total R$ 10.000), quem ganha R$ 7.000 paga 70% (R$ 2.800) e quem ganha R$ 3.000 paga 30% (R$ 1.200) — ambos ficam com 60% livres da própria renda.',
          'Modelo Híbrido (3 Contas): uma conta compartilhada recebe o valor das despesas fixas e metas do casal, enquanto cada pessoa mantém sua conta individual para gastos pessoais sem precisar prestar contas de cada cafezinho.',
          'Modelo 100% Unificado: todas as receitas entram em um único orçamento familiar, com uma "mesada pessoal" igual definida para cada um.',
        ],
      },
      {
        heading: 'A reunião financeira mensal de 20 minutos',
        paragraphs: [
          'Reserve 20 minutos no primeiro fim de semana de cada mês para revisar faturas fixas, metas em andamento (viagem, imóvel, reserva) e gastos extraordinários do próximo mês. Conversar sobre dinheiro em momentos tranquilos evita discussões quando o boleto vence.',
        ],
      },
    ],
    keyTakeaways: [
      'Quando há diferença relevante de renda, a divisão proporcional preserva a capacidade de poupança dos dois.',
      'Manter uma verba individual livre evita cobranças por pequenos gastos pessoais.',
      'Alinhem metas de médio prazo juntos (reserva da casa, viagens, troca de bens) com valores mensais claros.',
    ],
  },
  {
    slug: 'planejamento-13-salario-e-ferias',
    category: 'Metas',
    title: '13º salário e férias: como usar o dinheiro extra para virar o ano no azul',
    summary:
      'Evite que o 13º salário desapareça em compras de dezembro e aprenda a reservar parte dele para os gastos pesados de janeiro (IPVA, IPTU, seguro e material escolar).',
    readTimeMinutes: 4,
    updatedAt: '2026-12-30',
    sections: [
      {
        heading: 'A ilusão da sobra de dezembro e o susto de janeiro',
        paragraphs: [
          'Todo ano acontece o mesmo roteiro: em novembro e dezembro entra o 13º salário, dando sensação de folga imediata. Em janeiro, chegam juntos IPVA, IPTU, renovação de seguro, matrícula e material escolar — e quem gastou tudo no Natal começa o ano parcelando impostos com juros.',
        ],
      },
      {
        heading: 'Divisão inteligente do 13º em 3 destinos claros',
        paragraphs: [
          'Antes mesmo de a primeira parcela cair na conta, defina percentuais objetivos para o valor líquido do 13º:',
        ],
        bullets: [
          '40% a 50% para Despesas de Início de Ano ou Quitação de Dívidas: pague IPVA/IPTU à vista com desconto (quando vantajoso) ou elimine dívidas caras.',
          '30% para Reserva de Emergência ou Metas do Ano Seguinte: dá um salto imediato no seu patrimônio sem sacrificar o orçamento mensal.',
          '20% a 30% para Presentes, Ceia e Lazer de Fim de Ano: você aproveita as festas sem culpa e sem estourar o cartão de crédito em janeiro.',
        ],
        callout:
          'Atenção às férias: o adiantamento salarial das férias não é dinheiro "extra" — apenas o terço constitucional (1/3) é acréscimo real. Lembre-se de que no mês seguinte ao retorno o salário virá proporcionalmente menor.',
      },
    ],
    keyTakeaways: [
      'Liste já em novembro todas as contas anuais de janeiro e fevereiro para saber quanto reservar do 13º.',
      'Nas férias, trate apenas o adicional de 1/3 como renda extra; o restante paga as contas do mês seguinte.',
      'Aproveitar descontos à vista de IPVA e IPTU costuma render mais do que aplicações conservadoras de curto prazo.',
    ],
  },
  {
    slug: 'simular-financiamento-price',
    category: 'Metas',
    title: 'Financiamento e Tabela Price: entenda os juros embutidos e como amortizar',
    summary:
      'Descubra como funcionam as parcelas fixas da Tabela Price, por que você paga quase só juros no início do contrato e como pequenas amortizações extras cortam anos de dívida.',
    readTimeMinutes: 6,
    updatedAt: '2026-12-30',
    sections: [
      {
        heading: 'O que acontece por dentro de uma parcela fixa (Tabela Price)',
        paragraphs: [
          'A Tabela Price é o sistema mais usado em financiamentos de veículos, empréstimos pessoais e parcelamentos longos com juros. Nela, todas as parcelas têm o mesmo valor do começo ao fim, o que facilita encaixar no orçamento mensal.',
          'O detalhe que poucos percebem está na composição interna de cada parcela: nos primeiros meses, a maior parte do pagamento serve apenas para quitar juros, e apenas uma fração pequena reduz o saldo devedor real.',
        ],
      },
      {
        heading: 'Quanto os juros pesam em prazos longos',
        paragraphs: [
          'Em um financiamento de R$ 40.000 a 1,8% ao mês em 48 parcelas pela Tabela Price, a parcela fica em torno de R$ 1.251. Ao final dos 4 anos, o total pago chega a cerca de R$ 60.050 — mais de R$ 20.000 pagos apenas em juros (50% do valor financiado).',
        ],
        bullets: [
          'Reduzir o prazo de 48 para 36 meses no mesmo exemplo economiza mais de R$ 5.400 em juros.',
          'Dar uma entrada maior reduz o valor financiado e diminui os juros sobre cada mês restante.',
          'Compare sempre o CET (Custo Efetivo Total), que inclui seguros, tarifas e IOF — nunca olhe apenas a taxa nominal anunciada.',
        ],
      },
      {
        heading: 'O poder de antecipar as últimas parcelas (amortização)',
        paragraphs: [
          'No Brasil, o Código de Defesa do Consumidor garante o direito à quitação antecipada com redução proporcional dos juros. Ao antecipar as últimas parcelas de um financiamento Price, você obtém descontos expressivos porque elimina meses inteiros de juros compostos futuros.',
        ],
        callout:
          'Teste você mesmo: abra nossa Calculadora de Financiamento (Tabela Price) gratuita para comparar diferentes prazos e taxas antes de assinar qualquer contrato.',
      },
    ],
    keyTakeaways: [
      'Sempre compare o Custo Efetivo Total (CET) entre bancos, não apenas a taxa de juros mensal.',
      'Parcelas menores em prazos muito longos multiplicam o total de juros pagos.',
      'Antecipar parcelas de trás para frente com desconto de juros é uma das formas mais eficientes de economizar.',
    ],
  },
];
