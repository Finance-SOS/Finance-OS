<div align="center">

  <img src="./public/favicon.svg" width="96" height="96" alt="Finanças Pessoal Logo" />

  # 💰 Finanças Pessoal & Gestão Financeira

  **Plataforma Fullstack para Gestão Financeira, Faturas, Receitas, Compras Futuras e Metas de Economia**

  <p align="center">
    <a href="#-principais-recursos">Recursos</a> •
    <a href="#-arquitetura-do-sistema">Arquitetura</a> •
    <a href="#%EF%B8%8F-banco-de-dados-mongodb">Banco de Dados</a> •
    <a href="#-como-executar-o-projeto">Como Executar</a> •
    <a href="#-credenciais-da-conta-teste">Conta Teste</a> •
    <a href="#-referência-da-api-rest">API REST</a> •
    <a href="#-testes-automatizados">Testes</a> •
    <a href="#-configuração-de-e-mail-resend--smtp">E-mails</a>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/Versão-2.6.0-6366f1?style=for-the-badge&logo=rocket" alt="Versão 2.6.0" />
    <img src="https://img.shields.io/badge/React-19.3-61dafb?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7.0-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-8.3-646cff?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/TailwindCSS-v4-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="TailwindCSS v4" />
    <img src="https://img.shields.io/badge/Express-5.3-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-47a248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Vitest-5.1-6e9f18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
    <img src="https://img.shields.io/badge/Licença-MIT-10b981?style=for-the-badge" alt="Licença MIT" />
  </p>

</div>

---

## 📖 Visão Geral

O **Finanças Pessoal** é uma plataforma web fullstack projetada para gerenciar patrimônio, faturas, receitas, planejamento de compras futuras e metas de economia em um só lugar.

Construída com **React 19**, **TypeScript**, **Tailwind CSS v4**, **Express 5** e **MongoDB (Mongoose 9)** — com suporte tanto a servidor Express local/VPS quanto a funções serverless na **Vercel** — a aplicação combina um painel analítico executivo, separação completa entre **Faturas** e **Receitas** (no frontend e no banco de dados), organização por pastas sincronizadas na nuvem, simulador de compras futuras, tabelas interativas de metas de economia e segurança corporativa de sessão.

> [!TIP]
> **Performance & Resiliência:** As telas pesadas são carregadas sob demanda (`React.lazy`) e protegidas por `ErrorBoundary`. Projeções de lançamentos fixos e parcelados são calculadas virtualmente, operações em lote usam endpoints `bulk` em uma única requisição, comprovantes são comprimidos client-side e há sincronização híbrida com cache local isolado por usuário.

---

## ✨ Principais Recursos

### 📊 1. Painel Executivo (Dashboard & BI)
- **Fluxo de Caixa Consolidado (Hero Banner):** Acompanhamento em tempo real de Receitas Vencidas/Recebidas, Faturas do Mês, Saldo Líquido (Superávit/Déficit) e Taxa de Poupança com barra de progresso animada.
- **KPIs Executivos Inteligentes:**
  - **Total em Faturas:** Comparativo percentual frente à média histórica dos últimos 3 meses.
  - **Faturas Pendentes vs. Liquidadas:** Indicadores de volume e percentual de quitação mensal.
  - **Drill-down Interativo:** Clique em qualquer card de KPI, categoria ou pasta para navegar diretamente com o filtro aplicado.
- **Alertas de Vencimento de Faturas (`UpcomingBillsAlert`):** Destaque para contas atrasadas, que vencem hoje ou nos próximos dias (antecedência configurável em *Configurações*), com quitação em 1 clique.
- **Alerta de Receitas Vencidas (`UpcomingIncomesAlert`):** Lista receitas que já atingiram a data de vencimento e aguardam confirmação, com botão **Recebi** em 1 clique.
- **Gráficos Interativos (Recharts):**
  - **Rosca por Categoria:** Distribuição percentual com totalizadores centrais e filtros clicáveis.
  - **Evolução Semestral:** Gráfico de barras duplas comparando Receitas realizadas vs. Faturas dos últimos 6 meses.
- **Tetos e Orçamentos (`BudgetMonitoringWidget`):** Monitoramento de limites mensais por categoria com alertas visuais de estouro.
- **Top 5 Maiores Despesas (`TopExpensesCard`):** Visão rápida dos maiores compromissos do período.
- **Movimentação & Saldo por Conta (`AccountsBalanceCard`):** Consolida entradas vencidas, saídas e saldo líquido por conta/método (Pix, Cartão de Crédito, Dinheiro, etc.).
- **Resumo & Gestão por Pasta (`FoldersSummaryCard`):** Exibe totais de faturas e receitas por pasta/projeto, com ações para filtrar, renomear (em cascata no banco) ou excluir pastas.

---

### 💳 2. Gestão de Faturas / Despesas (Tela Dedicada)
- **Controle Exclusivo de Despesas:** Tela dedicada exclusivamente às faturas (`TransactionsTable`), com 3 cards interativos (**Total em faturas**, **Pagas** e **Pendentes**).
- **Lançamentos à Vista, Fixos ou Parcelados:** Projeções virtuais automáticas nos meses seguintes sem duplicar documentos no banco até edição ou quitação.
- **Ajuste Rápido de Vencimento:** Altere o dia de vencimento diretamente na tabela ou em massa para múltiplas faturas.
- **Pastas & Grupos no Cadastro e em Lote:** Atribua uma fatura a uma pasta existente ou crie uma nova pasta na hora do cadastro (`NewTransactionModal`), ou agrupe vários itens em massa (`FolderAssignModal`).
- **Ações em Massa via Bulk API:** Marcar como paga/pendente, mover para pasta ou excluir múltiplos itens em uma única requisição HTTP (`PATCH`/`DELETE /api/transactions/bulk`).
- **Comprovantes, Filtros & Exportação:** Upload de recibos com compressão JPEG client-side, busca em tempo real, filtros por categoria/status/pasta/período, duplicação rápida, exportação CSV e impressão/PDF.

---

### 📈 3. Gestão de Receitas / Entradas (Tela & Tabela Separadas)
- **Separação Total:** Tela dedicada (**Receitas**, `IncomesTable`) alimentada pela coleção própria `incomes` no MongoDB (com migração automática e transparente de receitas legadas).
- **Regra de Vencimento de Receitas (`isIncomeDue`):** Receitas agendadas para datas futuras **só são somadas ao total de receitas e ao saldo líquido quando atingem a data de vencimento** (ou caso sejam marcadas manualmente como **Recebidas**).
- **Indicadores Claros:** 3 cards interativos (**Receitas recebidas / vencidas**, **A vencer (agendadas)** e **Total previsto no período**), além de status diferenciados na tabela (**Recebido**, **A Receber** e **A Vencer**).
- **Organização Completa:** Pastas/projetos, recorrência fixa, edição inline, alteração rápida do dia de recebimento, ações em lote (`/api/incomes/bulk`) e exportação CSV.

---

### 🛍️ 4. Compras Futuras & Simulador de Impacto
- **Planejamento de Aquisições:** Cadastre compras planejadas com valor, parcelamento, data alvo, categoria, conta, prioridade (*Alta*, *Média*, *Baixa*), link e observações.
- **Simulador de Fluxo de Caixa (6 ou 12 meses):** Gráfico empilhado comparando despesas comprometidas (fixas + parcelas ativas) com o impacto mensal das compras simuladas.
- **Diagnóstico "Cabe no Bolso?":** Calcula saldo livre médio, pico mensal e alerta quando algum mês ultrapassa 85% da renda ou fica negativo.
- **Ações Rápidas:** Ative/desative itens da simulação, adie em +1 mês ou converta uma compra planejada diretamente em fatura real.

---

### 🐷 5. Metas de Economia (Tabelas Interativas de Depósitos)
- **6 Pré-Tabelas Prontas:** Meta R$ 1.000 Rápida, Desafio das 52 Semanas, Reserva de R$ 5.000, Desafio dos 100 Envelopes, Meta R$ 10.000 e Desafio dos 200 Depósitos.
- **Criador Personalizado:** Monte tabelas com 2 a 365 blocos nos modos *Dividir Meta*, *Valor Fixo* ou *Progressivo*, com cor e ícone personalizados.
- **Persistência na Nuvem:** Cada bloco marcado registra automaticamente a data do depósito na coleção `savingsgoals`, com filtros, ordenação e botão **Sortear Próximo**.

---

### 🎨 6. Experiência Visual, Perfil & Utilitários
- **Perfil do Usuário:** Upload de foto com recorte e compressão ou escolha entre 6 avatares vetoriais SVG, além de nome, telefone, ocupação e biografia.
- **5 Esquemas de Acento & Tema Claro/Escuro:** Índigo Real, Esmeralda, Ciano Neón, Rosa Elétrico e Âmbar Dourado, com alternador animado de tema (`ThemeSwitch`).
- **Modo Privacidade:** Oculta instantaneamente todos os valores monetários (`R$ •••••`) pelo botão no cabeçalho.
- **Multimoeda:** Suporte a **Real (`BRL`)**, **Dólar (`USD`)**, **Euro (`EUR`)** e **Libra (`GBP`)**.
- **Calculadora & Bloco de Notas:** Widgets flutuantes (calculadora arrastável e notas estilo post-it sincronizadas na coleção `notes`).

---

### 🛡️ 7. Segurança, Sessão & Backup
- **Autenticação & Criptografia:** Senhas com hash `bcryptjs` (salt 12), tokens JWT assinados e obrigatoriedade de `JWT_SECRET` em produção.
- **Proteção HTTP & Banco:** `Helmet`, `CORS` com allowlist em produção (`FRONTEND_URL` / `ALLOWED_ORIGINS`), `express-mongo-sanitize`, `express-rate-limit` e validação/whitelist estrita de payloads (`api/_lib/validators.ts`).
- **Telemetria de Inatividade:** Monitoramento de sessão com modal de aviso regressivo antes do logout automático.
- **Recuperação de Senha via OTP:** Código numérico de 6 dígitos (`crypto.randomInt`) enviado via **Resend API**, **SMTP** ou fallback **Ethereal**.
- **Backup & Restauração Completa (JSON):** Exportação e importação em arquivo JSON único que restaura faturas, receitas, pastas, categorias, contas, orçamentos, preferências, notas, compras futuras e metas diretamente de volta ao MongoDB.

---

## 🏗️ Arquitetura do Sistema

```mermaid
flowchart TB
    subgraph Frontend["🌐 Frontend (SPA React 19 + Vite 8)"]
        App["App.tsx + ErrorBoundary + React.lazy"]
        Views["Dashboard • Faturas • Receitas • Compras • Metas • Ajustes"]
        Hooks["useTransactions (Expenses + Incomes + Bulk + Folders)"]
        LocalCache[("Cache LocalStorage\n(Escopado por userId)")]
        App --> Views
        Views --> Hooks
        Hooks <--> LocalCache
    end

    subgraph Backend["⚙️ Backend Modular (Express 5 + Vercel Serverless)"]
        Express["server.ts + server/routes/*"]
        Vercel["api/*.ts (Serverless Functions)"]
        SharedLib["api/_lib/ (db.ts • models.ts • validators.ts • auth.ts • emailService.ts)"]
        Express --> SharedLib
        Vercel --> SharedLib
    end

    subgraph Database["🗄️ Persistência de Dados"]
        Mongo[("MongoDB / Atlas\n11 Coleções + Índices Compostos")]
    end

    Hooks -- "REST API (JSON + JWT Bearer)" --> Express
    Hooks -- "REST API (Produção Vercel)" --> Vercel
    SharedLib <--> Mongo
```

---

## 🗄️ Banco de Dados (MongoDB)

Todos os schemas são centralizados em [`api/_lib/models.ts`](file:///c:/Users/rafael.PLENABENEF/Downloads/Financas/api/_lib/models.ts) com índices compostos otimizados (sem índices simples redundantes em `userId`):

| Coleção | Finalidade | Índices Principais |
| :--- | :--- | :--- |
| `users` | Contas de usuário, perfil e código OTP de redefinição | `email` (único) |
| `transactions` | Faturas e despesas (à vista, fixas e parceladas) | `userId+date`, `userId+isPaid+date`, `userId+group`, `userId+recurrence` |
| `incomes` | Receitas e entradas (separadas das faturas) | `userId+date`, `userId+isPaid+date`, `userId+group`, `userId+recurrence` |
| `folders` | Pastas / projetos sincronizados para agrupar lançamentos | `userId+name` (único) |
| `categories` | Categorias personalizadas com cor, ícone e palavras-chave | `userId+categoryId` (único) |
| `accounts` | Contas bancárias, cartões e meios de pagamento | `userId+accountId` (único) |
| `budgets` | Tetos de gastos mensais por categoria | `userId+categoryKey+period` (único) |
| `preferences` | Moeda, tema, privacidade, alertas e timeouts de sessão | `userId` (único) |
| `notes` | Bloco de notas e lembretes financeiros | `userId+pinned+updatedAt` |
| `futurepurchases` | Compras futuras e parâmetros de simulação | `userId+targetDate+priority` |
| `savingsgoals` | Tabelas de metas de economia e blocos depositados | `userId+createdAt` |

---

## 📁 Estrutura de Diretórios

```
Planilha-de-Financas/
├── api/                                # Funções serverless (Vercel) e núcleo compartilhado de banco
│   ├── _lib/
│   │   ├── __tests__/validators.test.ts # Testes unitários de sanitização e validação
│   │   ├── auth.ts                     # Verificação JWT e validação de JWT_SECRET
│   │   ├── categories.ts               # Re-export do CategoryModel
│   │   ├── db.ts                       # Conexão MongoDB unificada com pool e cache
│   │   ├── emailService.ts             # Envio de e-mails OTP (Resend / SMTP / Ethereal)
│   │   ├── incomes.ts                  # Model de receitas e migração automática de legados
│   │   ├── initialUserData.ts          # Seed de categorias, contas, tetos e preferências
│   │   ├── models.ts                   # Fonte única dos 11 modelos Mongoose e índices
│   │   ├── transactions.ts             # Re-exports de DB e TransactionModel
│   │   └── validators.ts               # Whitelist e validação de lançamentos, pastas e blocos
│   ├── auth/[action].ts                # Endpoints de autenticação, perfil e OTP
│   ├── accounts.ts                     # CRUD e sync de contas bancárias
│   ├── budgets.ts                      # CRUD e sync de tetos orçamentários
│   ├── categories.ts                   # CRUD e sync de categorias
│   ├── folders.ts                      # CRUD e renomeação em cascata de pastas
│   ├── future-purchases.ts             # CRUD de compras futuras
│   ├── incomes.ts                      # CRUD + /bulk de receitas
│   ├── notes.ts                        # CRUD de notas financeiras
│   ├── preferences.ts                  # CRUD de preferências
│   ├── savings-goals.ts                # CRUD de metas de economia
│   └── transactions.ts                 # CRUD + /bulk de faturas/despesas
├── server/                             # Módulos do servidor Express local/produção
│   ├── middleware/auth.ts              # Middleware Express de autenticação JWT
│   └── routes/
│       ├── auth.ts                     # Rotas /api/auth/*
│       ├── folders.ts                  # Rotas /api/folders*
│       ├── incomes.ts                  # Rotas /api/incomes* (incluindo /bulk)
│       ├── settings.ts                 # Rotas /api/categories, /accounts, /budgets, /preferences
│       ├── transactions.ts             # Rotas /api/transactions* (incluindo /bulk)
│       └── workspace.ts                # Rotas /api/notes, /future-purchases, /savings-goals
├── scripts/                            # Scripts utilitários (seed, usuário teste, exportações)
├── src/                                # Código-fonte do frontend
│   ├── components/
│   │   ├── dashboard/                  # Widgets do Dashboard
│   │   │   ├── AccountsBalanceCard.tsx # Movimentação e saldo líquido por conta
│   │   │   ├── BudgetMonitoringWidget.tsx
│   │   │   ├── CashFlowHero.tsx
│   │   │   ├── DashboardCharts.tsx
│   │   │   ├── DashboardKPIs.tsx
│   │   │   ├── DashboardTooltip.tsx
│   │   │   ├── FoldersSummaryCard.tsx  # Resumo e gestão (renomear/excluir) de pastas
│   │   │   ├── TopExpensesCard.tsx
│   │   │   ├── UpcomingBillsAlert.tsx
│   │   │   └── UpcomingIncomesAlert.tsx # Alerta de receitas vencidas a confirmar
│   │   ├── settings/                   # Abas e modais de Configurações
│   │   ├── tables/                     # Componentes compartilhados entre Faturas e Receitas
│   │   │   ├── DeleteConfirmModal.tsx
│   │   │   ├── FolderAssignModal.tsx
│   │   │   └── TablePagination.tsx
│   │   ├── ui/
│   │   │   ├── CustomSelect.tsx
│   │   │   └── ErrorBoundary.tsx       # Recuperação de erros por aba/modal
│   │   ├── Auth.tsx
│   │   ├── Calculator.tsx
│   │   ├── Dashboard.tsx
│   │   ├── FuturePurchases.tsx
│   │   ├── Header.tsx
│   │   ├── InactivityWarningModal.tsx
│   │   ├── IncomesTable.tsx            # Tela dedicada de Receitas
│   │   ├── NewTransactionModal.tsx
│   │   ├── NotesWidget.tsx
│   │   ├── SavingsGoals.tsx
│   │   ├── Settings.tsx
│   │   ├── ThemeSwitch.tsx
│   │   └── TransactionsTable.tsx       # Tela dedicada de Faturas/Despesas
│   ├── hooks/
│   │   └── useTransactions.ts          # Estado separado de expenses/incomes, bulk e pastas
│   ├── lib/
│   │   ├── __tests__/                  # Testes unitários (dateUtils e futurePurchases)
│   │   ├── categoryIcons.tsx           # Ícones de categoria e formatação compartilhados
│   │   ├── constants.ts
│   │   ├── dateUtils.ts                # getOccurrences, isIncomeDue e ajuste de dia
│   │   ├── folders.ts                  # Cliente API e cache escopado de pastas
│   │   ├── futurePurchases.ts
│   │   ├── imageUtils.ts
│   │   ├── notes.ts
│   │   ├── savingsGoals.ts
│   │   ├── session.ts
│   │   ├── settings.ts                 # Configurações, sincronização e backup JSON
│   │   ├── useSessionManager.ts
│   │   └── utils.ts
│   ├── types.ts
│   └── App.tsx
├── server.ts                           # Entrada enxuta do servidor Express + Vite
├── vercel.json                         # Rewrites das APIs serverless na Vercel
├── vite.config.ts                      # Configuração Vite, Tailwind v4 e PWA
└── package.json
```

---

## 🚀 Como Executar o Projeto

### Pré-requisitos
- [Node.js](https://nodejs.org/) (versão 18 ou superior)
- [MongoDB](https://www.mongodb.com/) (instância local ou [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))

### Execução Local
1. **Clone o repositório e acesse a pasta:**
   ```bash
   git clone https://github.com/rafaelmm16/Planilha-de-Financas.git
   cd Planilha-de-Financas
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente:**
   ```bash
   cp .env.example .env
   ```
   Preencha no `.env`:
   ```env
   PORT=3000
   JWT_SECRET=coloque_uma_chave_secreta_super_segura_aqui
   MONGODB_URI=mongodb://localhost:27017/planilha_financas
   # Opcional em produção para CORS:
   FRONTEND_URL=https://seu-dominio.vercel.app
   ALLOWED_ORIGINS=https://seu-dominio.com
   ```

4. **Crie a conta de teste (opcional):**
   ```bash
   npm run user:test
   ```

5. **Inicie o ambiente de desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse em **`http://localhost:3000`**.

---

## 👤 Credenciais da Conta Teste

```bash
npm run user:test
```

| Campo | Valor Padrão |
| :--- | :--- |
| **E-mail** | `teste@teste.com` |
| **Senha** | `teste123` |
| **Conteúdo Inicial** | Categorias, contas, tetos orçamentários e lançamentos demonstrativos |

*(Para customizar: `npx tsx scripts/createTestUser.ts --email=seu@email.com --password=suasenha`)*

---

## 📡 Referência da API REST

### Autenticação & Perfil (`/api/auth`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | ❌ | Cadastra um novo usuário com dados iniciais |
| `POST` | `/api/auth/login` | ❌ | Autentica o usuário e retorna o token JWT |
| `GET` | `/api/auth/verify` | ✅ | Valida a autenticidade e expiração do token |
| `PUT` / `PATCH` | `/api/auth/profile` | ✅ | Atualiza dados cadastrais, cargo, bio e avatar |
| `POST` | `/api/auth/forgot-password` | ❌ | Gera e envia código OTP de recuperação por e-mail |
| `POST` | `/api/auth/reset-password` | ❌ | Valida o código OTP e redefine a senha |

### Faturas / Despesas (`/api/transactions`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/transactions` | ✅ | Lista todas as faturas/despesas do usuário |
| `POST` | `/api/transactions` | ✅ | Cria uma nova fatura (à vista, fixa ou parcelada) |
| `PUT` | `/api/transactions/:id` | ✅ | Atualiza uma fatura específica (com validação de campos) |
| `DELETE` | `/api/transactions/:id` | ✅ | Remove uma fatura e sua série recorrente associada |
| `POST` / `PATCH` / `DELETE` | `/api/transactions/bulk` | ✅ | Importação de backup, atualização ou exclusão em lote |

### Receitas / Entradas (`/api/incomes`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/incomes` | ✅ | Lista todas as receitas (e migra receitas legadas automaticamente) |
| `POST` | `/api/incomes` | ✅ | Cadastra uma nova receita na coleção `incomes` |
| `PUT` | `/api/incomes/:id` | ✅ | Atualiza uma receita específica |
| `DELETE` | `/api/incomes/:id` | ✅ | Remove uma receita e sua série recorrente |
| `POST` / `PATCH` / `DELETE` | `/api/incomes/bulk` | ✅ | Importação de backup, atualização ou exclusão em lote |

### Pastas & Projetos (`/api/folders`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/folders` | ✅ | Lista todas as pastas salvas e usadas em faturas/receitas |
| `POST` | `/api/folders` | ✅ | Cria ou atualiza uma pasta |
| `PUT` | `/api/folders` | ✅ | Renomeia uma pasta propagando em `transactions` e `incomes` |
| `DELETE` | `/api/folders/:name` | ✅ | Exclui a pasta e desvincula dos lançamentos |

### Compras Futuras, Metas, Notas & Configurações (`/api/*`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/future-purchases` e `/:id` | ✅ | Gestão de compras planejadas e simulações |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/savings-goals` e `/:id` | ✅ | Gestão de tabelas de metas de economia |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/notes` e `/:id` | ✅ | Gestão do bloco de notas financeiras |
| `GET` / `POST` | `/api/categories` e `/api/categories/sync` | ✅ | Consulta e sincronização das categorias |
| `GET` / `POST` | `/api/accounts` e `/api/accounts/sync` | ✅ | Consulta e sincronização das contas/cartões |
| `GET` / `POST` | `/api/budgets` e `/api/budgets/sync` | ✅ | Consulta e sincronização dos tetos orçamentários |
| `GET` / `PUT` / `POST` | `/api/preferences` | ✅ | Sincronização de preferências visuais, moeda e sessão |

---

## 🧪 Testes Automatizados

O projeto conta com suíte de testes unitários em **Vitest** cobrindo regras financeiras críticas e validadores da API:

```bash
npm test
```

- [`src/lib/__tests__/dateUtils.test.ts`](file:///c:/Users/rafael.PLENABENEF/Downloads/Financas/src/lib/__tests__/dateUtils.test.ts): validação de `isIncomeDue`, projeções de recorrências/parcelas (`getOccurrences`) e ajuste de dias em meses curtos/bissextos.
- [`src/lib/__tests__/futurePurchases.test.ts`](file:///c:/Users/rafael.PLENABENEF/Downloads/Financas/src/lib/__tests__/futurePurchases.test.ts): projeção mensal de saldo livre antes e depois de compras parceladas simuladas.
- [`api/_lib/__tests__/validators.test.ts`](file:///c:/Users/rafael.PLENABENEF/Downloads/Financas/api/_lib/__tests__/validators.test.ts): sanitização de payloads, datas ISO, valores monetários, nomes de pastas e blocos de metas.

---

## 📧 Configuração de E-mail (Resend & SMTP)

### Opção 1: Resend API (Recomendado)
```env
RESEND_API_KEY=re_sua_chave_api_do_resend_aqui
RESEND_FROM="Finanças Pro <onboarding@resend.dev>"
```

### Opção 2: Servidor SMTP Tradicional
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu.email@gmail.com
SMTP_PASS=sua_senha_de_aplicativo_de_16_digitos
SMTP_FROM="Finanças Pessoal" <seu.email@gmail.com>
```

> 🧪 **Fallback de Desenvolvimento:** Sem `RESEND_API_KEY` ou `SMTP_*` configurados, o sistema gera automaticamente uma conta temporária no **Ethereal Mail** e imprime o link de visualização no console do servidor.

---

## 📜 Scripts do Projeto

```bash
npm run dev                  # Desenvolvimento com Hot-Reload (Vite + Express)
npm test                     # Executa a suíte de testes unitários (Vitest)
npm run lint                 # Validação estática de tipos (tsc --noEmit)
npm run build                # Build otimizado de produção (Vite + esbuild server)
npm run start                # Executa o bundle compilado (dist/server.cjs)
npm run user:test            # Cria usuário de teste com dados simulados
npm run seed:mock            # Popula dados demonstrativos
npm run db:export-categories # Exporta categorias padrão para o banco
npm run db:export-all        # Exportação integral de dados para o MongoDB
npm run clean                # Limpa artefatos de build
```

---

## 📄 Licença

Este projeto é distribuído sob a licença **MIT**. Você é livre para utilizar, modificar e distribuir este software para fins pessoais, educacionais ou comerciais.

<div align="center">
  <sub>Construído com React 19, TypeScript, Tailwind CSS v4, Express 5 e MongoDB.</sub>
</div>
