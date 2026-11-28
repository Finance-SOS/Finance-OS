<div align="center">
  <img src="./public/favicon.svg" width="80" height="80" alt="Finanças Logo" />

  # Finanças

  **Plataforma fullstack de controle financeiro pessoal: faturas, receitas, compras futuras e metas de economia.**

  <p>
    <a href="#funcionalidades">Funcionalidades</a> ·
    <a href="#arquitetura">Arquitetura</a> ·
    <a href="#banco-de-dados">Banco de Dados</a> ·
    <a href="#como-executar">Como Executar</a> ·
    <a href="#referência-da-api">API REST</a> ·
    <a href="#testes-automatizados">Testes</a> ·
    <a href="#deploy-em-produção">Deploy</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/versão-2.6.0-4f46e5?style=flat-square" alt="Versão 2.6.0" />
    <img src="https://img.shields.io/badge/React-19.3-0ea5e9?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7.0-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Express-5.3-18181b?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-16a34a?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Vitest-5.1-65a30d?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
    <img src="https://img.shields.io/badge/licença-MIT-10b981?style=flat-square" alt="Licença MIT" />
  </p>
</div>

---

## Visão Geral

O **Finanças** é uma aplicação web fullstack (PWA) construída para centralizar o acompanhamento de despesas, receitas, planejamento de compras futuras e metas de poupança em uma interface limpa e responsiva.

O backend compartilha modelos, conexão MongoDB e camada de validação entre um **servidor Express 5** (para desenvolvimento local e hospedagem Node.js) e **funções serverless na Vercel** (`api/*.ts`), garantindo paridade entre os dois ambientes.

> [!NOTE]
> **Performance e resiliência:** as telas principais são carregadas sob demanda (`React.lazy`) e isoladas por `ErrorBoundary`; recorrências e parcelas são projetadas virtualmente sem duplicar registros no banco; operações em lote usam endpoints `/bulk`; e o cache local é isolado por usuário autenticado.

---

## Funcionalidades

### 1. Painel Geral (Dashboard)
- **Fluxo de caixa consolidado (`CashFlowHero`):** acompanha receitas vencidas/recebidas, faturas do mês, saldo líquido e taxa de poupança.
- **Indicadores e drill-down (`DashboardKPIs`):** comparativo percentual das faturas frente à média dos últimos 3 meses, volume pago vs. pendente e navegação direta com filtros aplicados.
- **Alertas acionáveis:**
  - `UpcomingBillsAlert`: destaca contas atrasadas, vencendo hoje ou nos próximos dias (antecedência configurável), com quitação em 1 clique.
  - `UpcomingIncomesAlert`: lista receitas já vencidas aguardando confirmação de recebimento.
- **Visualizações analíticas (`DashboardCharts`):** gráfico de rosca por categoria com filtro clicável e evolução semestral comparando receitas e despesas (Recharts).
- **Orçamentos, contas e pastas:** monitoramento de tetos mensais por categoria (`BudgetMonitoringWidget`), top 5 maiores despesas (`TopExpensesCard`), saldo líquido por conta (`AccountsBalanceCard`) e gestão de pastas com renomeação em cascata (`FoldersSummaryCard`).

### 2. Gestão de Faturas / Despesas
- **Tela dedicada (`TransactionsTable`):** controle exclusivo de despesas com visão em tabela (desktop) e cartões compactos (mobile).
- **Lançamentos flexíveis:** suporte a gastos à vista, fixos (mensal, semanal ou anual) e parcelados (até 240x) com projeção virtual nos meses seguintes.
- **Ações em lote:** alteração coordenada do dia de vencimento, agrupamento em pastas (`FolderAssignModal`), marcação como pago/pendente e exclusão com modal de confirmação (`DeleteConfirmModal`).
- **Comprovantes e exportação:** upload com compressão JPEG client-side, visualização segura via `Blob` URL, filtros avançados, impressão/PDF e exportação CSV protegida contra *CSV Formula Injection*.

### 3. Gestão de Receitas / Entradas
- **Coleção dedicada (`incomes`):** separação completa entre faturas e receitas no frontend (`IncomesTable`) e no MongoDB, com migração automática de dados legados.
- **Regra de vencimento (`isIncomeDue`):** receitas futuras só entram no saldo consolidado quando atingem a data prevista ou quando marcadas manualmente como recebidas.
- **Controles completos:** status diferenciados (*Recebido*, *A Receber*, *A Vencer*), edição inline, alteração rápida de data, pastas, ações em lote (`/api/incomes/bulk`) e exportação CSV segura.

### 4. Compras Futuras & Simulador de Impacto
- **Planejamento de aquisições (`FuturePurchases`):** cadastro de compras planejadas com valor, parcelamento, data alvo, categoria, conta, prioridade (*Alta*, *Média*, *Baixa*), link externo validado e observações.
- **Simulador de 6 ou 12 meses:** projeta despesas comprometidas junto às parcelas simuladas, calcula saldo livre médio e sinaliza meses com comprometimento acima de 85% da renda ou saldo negativo.
- **Conversão direta:** adie uma compra em `+1 mês`, ligue/desligue da simulação ou converta em fatura real em 1 clique.

### 5. Metas de Economia
- **6 modelos prontos (`SavingsGoals`):** Meta R$ 1.000 Rápida, Desafio das 52 Semanas, Reserva de R$ 5.000, Desafio dos 100 Envelopes, Meta R$ 10.000 e Desafio dos 200 Depósitos.
- **Criador personalizado:** gere tabelas de 2 a 365 blocos nos modos *Dividir Meta*, *Valor Fixo* ou *Progressivo*.
- **Interação persistida na nuvem:** cada bloco clicado registra automaticamente o depósito e a data na coleção `savingsgoals`, com filtros, ordenação e sorteio do próximo depósito.

### 6. Experiência, Acessibilidade & Utilitários
- **Interface limpa e responsiva:** tipografia `Inter` + `JetBrains Mono` para números tabulares, modo claro/escuro sem FOUC, 5 esquemas de cor de acento e suporte a zoom nativo em dispositivos móveis.
- **Multimoeda e privacidade:** suporte a `BRL`, `USD`, `EUR` e `GBP`, além de botão rápido no cabeçalho para ocultar valores (`R$ •••••`).
- **Perfil e utilitários:** foto de perfil ou avatares SVG, calculadora flutuante arrastável e bloco de notas sincronizado na nuvem (`notes`).

### 7. Segurança, Acesso Exclusivo & Backup
- **Acesso exclusivo do proprietário (`OWNER_EMAIL`):** apenas o e-mail definido em `OWNER_EMAIL` pode autenticar, recuperar senha ou consumir qualquer rota da API; o cadastro público (`/api/auth/register`) está permanentemente desativado e qualquer token de outro e-mail é rejeitado (modo *fail-closed*).
- **Autenticação e recuperação:** senhas com `bcryptjs` (salt 12), JWT com obrigatoriedade de `JWT_SECRET` em produção, códigos OTP gerados via `crypto.randomInt` e verificados em tempo constante (`crypto.timingSafeEqual`), enviados exclusivamente via **Resend** ou **SMTP** configurados.
- **Proteções de API e frontend:** `Helmet`, CORS com allowlist estrita em produção (`FRONTEND_URL` / `ALLOWED_ORIGINS`), `express-mongo-sanitize`, `express-rate-limit`, whitelist de payloads em [`api/_lib/validators.ts`](api/_lib/validators.ts), bloqueio de esquemas perigosos (`javascript:`, `vbscript:`, `data:image/svg+xml`, `data:text/html`) e visualização segura de comprovantes sem `document.write`.
- **Controle de sessão e backup:** monitoramento de inatividade com modal regressivo (`InactivityWarningModal`) e backup/restauração completa em JSON sincronizado com o MongoDB.

---

## Arquitetura

```mermaid
flowchart TB
    subgraph Frontend["Frontend (React 19 + TypeScript + Vite 8)"]
        App["App.tsx (React.lazy + ErrorBoundary)"]
        Views["Dashboard · Faturas · Receitas · Compras · Metas · Configurações"]
        Hooks["useTransactions (Expenses · Incomes · Bulk · Folders)"]
        Safe["safeLinks.ts (Blob Preview · URL Validation · Safe CSV)"]
        Cache[("LocalStorage\n(escopado por userId)")]
        App --> Views
        Views --> Hooks
        Views --> Safe
        Hooks <--> Cache
    end

    subgraph Backend["Backend (Express 5 + Vercel Serverless)"]
        Express["server.ts + server/routes/*"]
        Vercel["api/*.ts (Serverless Functions)"]
        Shared["api/_lib/ (db · models · validators · auth · emailService)"]
        Express --> Shared
        Vercel --> Shared
    end

    subgraph Database["Persistência"]
        Mongo[("MongoDB / Atlas\n11 Coleções + Índices Compostos")]
    end

    Hooks -- "REST API (JSON + JWT Bearer)" --> Express
    Hooks -- "REST API (Produção Vercel)" --> Vercel
    Shared <--> Mongo
```

---

## Banco de Dados

Todos os schemas e índices compostos estão centralizados em [`api/_lib/models.ts`](api/_lib/models.ts):

| Coleção | Finalidade | Índices Principais |
| :--- | :--- | :--- |
| `users` | Usuários, perfil e código OTP de redefinição | `email` (único) |
| `transactions` | Faturas e despesas (à vista, fixas e parceladas) | `userId+date`, `userId+isPaid+date`, `userId+group`, `userId+recurrence` |
| `incomes` | Receitas e entradas (separadas das faturas) | `userId+date`, `userId+isPaid+date`, `userId+group`, `userId+recurrence` |
| `folders` | Pastas/projetos sincronizados | `userId+name` (único) |
| `categories` | Categorias personalizadas (cor, ícone e palavras-chave) | `userId+categoryId` (único) |
| `accounts` | Contas bancárias, cartões e meios de pagamento | `userId+accountId` (único) |
| `budgets` | Tetos mensais por categoria | `userId+categoryKey+period` (único) |
| `preferences` | Moeda, tema, privacidade, alertas e timeouts | `userId` (único) |
| `notes` | Bloco de notas financeiras | `userId+pinned+updatedAt` |
| `futurepurchases` | Compras planejadas e simulação | `userId+targetDate+priority` |
| `savingsgoals` | Tabelas de metas de economia e blocos marcados | `userId+createdAt` |

---

## Estrutura de Diretórios

```text
Financas/
├── api/                                 # Funções serverless (Vercel) e núcleo compartilhado
│   ├── _lib/
│   │   ├── __tests__/                   # Testes unitários (auth.test.ts e validators.test.ts)
│   │   ├── auth.ts                      # Verificação JWT, JWT_SECRET e bloqueio OWNER_EMAIL
│   │   ├── categories.ts                # Re-export do CategoryModel
│   │   ├── db.ts                        # Conexão MongoDB com pool, cache e stripMongoOperators
│   │   ├── emailService.ts              # Envio de OTP (Resend / SMTP)
│   │   ├── incomes.ts                   # Model de receitas e migração de legados
│   │   ├── initialUserData.ts           # Seed inicial de categorias, contas e preferências
│   │   ├── models.ts                    # Definição das 11 coleções Mongoose
│   │   ├── transactions.ts              # Re-exports de DB e TransactionModel
│   │   └── validators.ts                # Whitelist e sanitização de payloads
│   ├── auth/[action].ts                 # Login, registro, verificação, perfil e OTP
│   ├── accounts.ts                      # CRUD e sync de contas
│   ├── budgets.ts                       # CRUD e sync de orçamentos
│   ├── categories.ts                    # CRUD e sync de categorias
│   ├── folders.ts                       # CRUD e renomeação em cascata de pastas
│   ├── future-purchases.ts              # CRUD de compras futuras
│   ├── incomes.ts                       # CRUD + /bulk de receitas
│   ├── notes.ts                         # CRUD de notas
│   ├── preferences.ts                   # CRUD de preferências
│   ├── savings-goals.ts                 # CRUD de metas de economia
│   └── transactions.ts                  # CRUD + /bulk de faturas
├── server/                              # Rotas e middlewares do servidor Express 5
│   ├── middleware/auth.ts
│   └── routes/                          # auth, folders, incomes, settings, transactions, workspace
├── scripts/                             # Utilitários CLI restritos a OWNER_EMAIL (exportações)
├── src/
│   ├── components/
│   │   ├── dashboard/                   # Widgets do Painel Geral
│   │   ├── settings/                    # Abas e modais de Configurações
│   │   ├── tables/                      # DeleteConfirmModal, FolderAssignModal, TablePagination
│   │   ├── ui/                          # CustomSelect, ErrorBoundary
│   │   └── *.tsx                        # Auth, Dashboard, TransactionsTable, IncomesTable, etc.
│   ├── hooks/
│   │   └── useTransactions.ts           # Estado de despesas/receitas, bulk e pastas
│   ├── lib/
│   │   ├── __tests__/                   # dateUtils.test.ts, futurePurchases.test.ts, safeLinks.test.ts
│   │   ├── dateUtils.ts                 # Projeção de ocorrências, isIncomeDue e ajuste de datas
│   │   ├── safeLinks.ts                 # Validação de URLs/imagens, Blob preview e CSV seguro
│   │   ├── settings.ts                  # Preferências, sincronização e backup JSON
│   │   └── *.ts                         # folders, futurePurchases, imageUtils, notes, savingsGoals, session
│   ├── App.tsx
│   └── types.ts
├── server.ts                            # Ponto de entrada do servidor Express + Vite
├── vercel.json                          # Rewrites das APIs serverless na Vercel
├── vite.config.ts                       # Vite 8, Tailwind v4 e vite-plugin-pwa
└── package.json
```

---

## Como Executar

### Pré-requisitos
- **Node.js** 18 ou superior
- **MongoDB** local ou [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)

### Passo a passo
1. **Clone o repositório e instale as dependências:**
   ```bash
   git clone https://github.com/rafaelmm16/Planilha-de-Financas.git
   cd Planilha-de-Financas
   npm install
   ```

2. **Crie o arquivo `.env` a partir do modelo:**
   ```bash
   # Linux / macOS / Git Bash
   cp .env.example .env

   # PowerShell (Windows)
   Copy-Item .env.example .env
   ```

3. **Configure as variáveis de ambiente essenciais no `.env`:**

   | Variável | Obrigatória | Descrição |
   | :--- | :---: | :--- |
   | `PORT` | Não | Porta HTTP do servidor Express (padrão: `3000`). |
   | `OWNER_EMAIL` | **Sim** | E-mail exclusivo autorizado a fazer login e alterar o banco de dados (modo *fail-closed*). |
   | `JWT_SECRET` | Sim (produção) | Chave secreta usada para assinar e verificar tokens JWT. |
   | `MONGODB_URI` | Sim | String de conexão do MongoDB local ou Atlas. |
   | `FRONTEND_URL` | Produção | Origem principal permitida pelo CORS. |
   | `ALLOWED_ORIGINS` | Opcional | Lista separada por vírgula de origens extras permitidas no CORS. |
   | `RESEND_API_KEY` | Opcional | Chave da API Resend para envio de e-mails de recuperação (recomendado). |
   | `RESEND_FROM` | Opcional | Remetente configurado no Resend (ex.: `"Finanças <noreply@seudominio.com>"`). |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Opcional | Alternativa via servidor SMTP tradicional (ex.: Gmail com senha de aplicativo). |

4. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse **`http://localhost:3000`**.

---

## Referência da API

Todas as rotas protegidas exigem o cabeçalho `Authorization: Bearer <token>`.

### Autenticação & Perfil (`/api/auth`)
| Método | Endpoint | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Bloqueado | Sempre retorna `403` (cadastro público desativado) |
| `POST` | `/api/auth/login` | Proprietário | Autentica somente `OWNER_EMAIL` e retorna JWT + dados do usuário |
| `GET` | `/api/auth/verify` | Sim | Valida o token atual e confirma `OWNER_EMAIL` |
| `PUT` / `PATCH` | `/api/auth/profile` | Sim | Atualiza nome, cargo, telefone, bio e avatar |
| `POST` | `/api/auth/forgot-password` | Proprietário | Gera e envia código OTP de 6 dígitos apenas para `OWNER_EMAIL` |
| `POST` | `/api/auth/reset-password` | Proprietário | Valida o código OTP e redefine a senha de `OWNER_EMAIL` |

### Faturas (`/api/transactions`) e Receitas (`/api/incomes`)
| Método | Endpoint | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/transactions` · `/api/incomes` | Sim | Lista registros do usuário (com migração automática em `/api/incomes`) |
| `POST` | `/api/transactions` · `/api/incomes` | Sim | Cria um novo lançamento validado por whitelist |
| `PUT` | `/api/transactions/:id` · `/api/incomes/:id` | Sim | Atualiza um registro específico |
| `DELETE` | `/api/transactions/:id` · `/api/incomes/:id` | Sim | Remove o registro e sua série recorrente associada |
| `POST` / `PATCH` / `DELETE` | `/api/transactions/bulk` · `/api/incomes/bulk` | Sim | Importação, atualização ou exclusão em lote |

### Pastas, Planejamento, Metas, Notas & Configurações
| Método | Endpoint | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/folders` e `/api/folders/:name` | Sim | Lista, cria, renomeia em cascata ou exclui pastas |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/future-purchases` e `/:id` | Sim | CRUD de compras planejadas e simulação |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/savings-goals` e `/:id` | Sim | CRUD de metas de economia e depósitos por bloco |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/notes` e `/:id` | Sim | CRUD do bloco de notas financeiras |
| `GET` / `POST` / `DELETE` | `/api/categories`, `/sync`, `/:categoryId` | Sim | Gestão e sincronização de categorias |
| `GET` / `POST` / `DELETE` | `/api/accounts`, `/sync`, `/:accountId` | Sim | Gestão e sincronização de contas/cartões |
| `GET` / `POST` | `/api/budgets` e `/api/budgets/sync` | Sim | Gestão e sincronização de tetos orçamentários |
| `GET` / `PUT` / `POST` | `/api/preferences` | Sim | Sincronização de preferências visuais, moeda e sessão |

---

## Testes Automatizados

A suíte utiliza **Vitest** e cobre atualmente **5 arquivos (26 testes)**:

```bash
npm test
```

- [`api/_lib/__tests__/auth.test.ts`](api/_lib/__tests__/auth.test.ts): controle de acesso exclusivo por `OWNER_EMAIL` (fail-closed e rejeição de tokens de terceiros).
- [`api/_lib/__tests__/validators.test.ts`](api/_lib/__tests__/validators.test.ts): sanitização de lançamentos, notas, compras futuras, preferências, perfil, metas de economia e remoção de operadores NoSQL.
- [`src/lib/__tests__/dateUtils.test.ts`](src/lib/__tests__/dateUtils.test.ts): regra `isIncomeDue`, projeções fixas/parceladas/semanais/anuais (`getOccurrences`), deduplicação e ajuste de dias em meses curtos/bissextos.
- [`src/lib/__tests__/futurePurchases.test.ts`](src/lib/__tests__/futurePurchases.test.ts): projeção mensal de saldo livre antes e após compras parceladas simuladas.
- [`src/lib/__tests__/safeLinks.test.ts`](src/lib/__tests__/safeLinks.test.ts): bloqueio de SVG/HTML/XSS em imagens base64, validação de URLs externas e escape contra *CSV Formula Injection*.

---

## Deploy em Produção

### Servidor Node.js (VPS / Render / Railway / Fly.io)
```bash
npm ci
npm run build
NODE_ENV=production npm start
```
O comando `npm run build` gera o frontend PWA em `dist/` e o bundle do servidor Express em `dist/server.cjs`.

### Vercel (Frontend estático + Serverless Functions)
1. Importe o repositório na Vercel.
2. Configure as variáveis de ambiente obrigatórias (`OWNER_EMAIL`, `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL` e opcionalmente `RESEND_API_KEY`).
3. O roteamento das APIs em `api/*.ts` já está configurado em [`vercel.json`](vercel.json).

---

## Scripts Disponíveis

| Script | Comando | Finalidade |
| :--- | :--- | :--- |
| `npm run dev` | `tsx watch server.ts` | Desenvolvimento fullstack com hot-reload |
| `npm run lint` | `tsc --noEmit` | Verificação estática de tipos TypeScript |
| `npm test` | `vitest run` | Executa todos os testes unitários |
| `npm run build` | `vite build && esbuild ...` | Build de produção (frontend PWA + `dist/server.cjs`) |
| `npm start` | `node dist/server.cjs` | Inicia o servidor compilado |
| `npm run db:export-categories` | `tsx scripts/exportCategoriesToDB.ts` | Exporta categorias padrão para `OWNER_EMAIL` |
| `npm run db:export-all` | `tsx scripts/exportAllToDB.ts` | Exportação completa para `OWNER_EMAIL` |
| `npm run clean` | `rm -rf dist server.js` | Remove artefatos de build |

---

## Licença

Distribuído sob a licença **MIT**.
