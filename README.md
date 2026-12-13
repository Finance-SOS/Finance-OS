<div align="center">
  <img src="./public/favicon.svg" width="76" height="76" alt="Finanças Logo" />

  # Finanças

  **Plataforma fullstack (PWA) de controle financeiro pessoal com layout Bento Grid em vidro fosco, cabeçalho atmosférico Ocean Teal, sincronização automática entre dispositivos (Desktop ↔ Mobile) e conformidade completa de Segurança & LGPD.**

  <p>
    <a href="#novidades-da-v300">Novidades v3.0</a> ·
    <a href="#funcionalidades">Funcionalidades</a> ·
    <a href="#arquitetura">Arquitetura</a> ·
    <a href="#banco-de-dados">Banco de Dados</a> ·
    <a href="#referência-da-api">API REST</a> ·
    <a href="#segurança-e-conformidade">Segurança & LGPD</a> ·
    <a href="#testes-automatizados">Testes</a> ·
    <a href="#deploy-em-produção">Deploy</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/versão-3.0.0-156773?style=flat-square" alt="Versão 3.0.0" />
    <img src="https://img.shields.io/badge/React-19.3-0ea5e9?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7.0_(strict)-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript strict" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Express-5.3-18181b?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-16a34a?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Vitest-5.1_(172_testes)-65a30d?style=flat-square&logo=vitest&logoColor=white" alt="Vitest 172 testes" />
    <img src="https://img.shields.io/badge/licença-MIT-10b981?style=flat-square" alt="Licença MIT" />
  </p>
</div>

---

## Visão Geral

O **Finanças** é uma aplicação web fullstack (PWA) projetada para organizar despesas, receitas, compras futuras, metas de economia e notas financeiras com uma interface moderna em Bento Grid, rápida e responsiva — sem depender de planilhas complexas.

O backend compartilha **uma única camada de serviços, validação, criptografia e modelos** (`api/_lib/*`) entre o **servidor Express 5** (desenvolvimento local e deploy Node.js) e as **12 funções serverless na Vercel** (`api/*.ts`), garantindo comportamento idêntico nos dois ambientes.

### Novidades da v3.0.0 (*Ocean Teal Bento & Realtime Sync*)
- **Novo layout Bento Grid atmosférico (estilo Ocean Teal):** cabeçalho *full-width* com degradê verde-petróleo que se funde à superfície clara *ice-mist* (`#eef3f4`) ou *deep ocean slate* (`#0b1317`) no modo escuro, **navegação superior flutuante em pílula translúcida** (com barra inferior otimizada no mobile), botões de ação em pílula, faixa de 4 KPIs em vidro fosco com mini sparklines, medidor radial segmentado e card escuro de atenção — preservando a tela de login minimalista.
- **Caixa ao vivo no cabeçalho & receitas contabilizadas no vencimento:** indicador **Caixa** em tempo real no cabeçalho (`calculateCurrentCashBalance`), soma automática do saldo acumulado de meses anteriores às receitas do Dashboard (`calculatePreviousMonthsCarryover`) e regra estrita de vencimento (`isIncomeDue`) para que receitas futuras só entrem no saldo e nas entradas a partir da data em que vencem.
- **Alertas de vencimento/recebimento & liquidação automática de receitas:** central de notificações (sininho interativo no cabeçalho) e widgets de alerta no Dashboard avisando antecipadamente quando faturas estão prestes a vencer ou receitas estão prestes a receber (inclusive cruzando virada de mês). No dia do vencimento de uma receita, o sistema exibe o aviso correspondente e a altera automaticamente para **paga/recebida**.
- **Tela de Personalização do Perfil & 8 avatares vetoriais:** aba **Perfil** redesenhada no padrão Ocean Teal com **8 avatares SVG *full-bleed*** (sem vazamento de borda), preview do **Cartão de Membro** em tempo real, contador de biografia e barra de completude do perfil.
- **Assistente Financeiro (Bot) 100% local & offline:** chat interativo acessível pelo botão flutuante **Assistente**, pelo topo (desktop) ou via `Ctrl+K`, processando tudo no próprio navegador (zero custo, sem API key e privacidade total). Responde perguntas em português natural sobre saldo, gastos por categoria, vencimentos, orçamentos, parcelamentos e metas; **lança faturas e receitas por mensagem** com cartão interativo de revisão/status (`Pendente`/`Pago`); **simula compras parceladas** nos próximos meses e gera dicas personalizadas de economia.
- **Sincronização automática em tempo real entre dispositivos (Desktop ↔ Mobile):** novo endpoint leve `GET /api/sync` + motor [`useRealtimeSync`](src/hooks/useRealtimeSync.ts) que detecta alterações em segundos por impressão digital de cada domínio, faz retentativa automática por domínio em caso de falha transitória e atualiza silenciosamente apenas o que mudou — sem recarregar a página e protegido contra conflitos de edição local ou troca de sessão.
- **Resiliência MongoDB & Blindagem de Segurança/LGPD (40 controles):** reconexão imediata após ociosidade + retry automático em [`api/_lib/db.ts`](api/_lib/db.ts) e retry de `503` no frontend, revogação imediata de `tokenVersion` em todas as rotas, bloqueio atômico contra força bruta no login/troca de senha/exclusão de conta/OTP, rate limit serverless com proteção de memória, criptografia opcional AES-256-GCM por campo sensível, logs seguros sem PII, CSP na Vercel, gestão granular de consentimento e cookies (opt-in estrito para AdSense e Microsoft Clarity com Consent Mode V2), exclusão definitiva de conta (`DELETE /api/auth/account`), alteração autenticada de senha com renovação automática de sessão, revogação global de sessões, script de backup automatizado, CI de segurança e **0 vulnerabilidades** no `npm audit`.

---

## Funcionalidades

### 1. Painel Geral (Dashboard em Bento Grid)
- **Cabeçalho com Caixa Atual & Central de Notificações (`Header`):** pílula **Caixa** exibindo o saldo acumulado real até hoje (contabilizando apenas receitas vencidas e faturas pagas) e botão de notificações (sininho com badge) listando faturas prestes a vencer, receitas prestes a receber e receitas vencendo hoje.
- **Faixa de 4 KPIs em vidro fosco (`DashboardKPIs`):** receitas vencidas do período somadas ao saldo acumulado de meses anteriores (*carryover*) com margem livre, total em faturas com comparativo sobre a média trimestral, percentual de faturas quitadas e contador de pendências/atrasadas — cada card com mini gráfico de barras (*sparkline*) e clique direto para a visão filtrada.
- **Bento Superior (`VeloraTopBento` em `DashboardCharts`):**
  - **Despesas por Categoria:** gráfico interativo em hastes/pontos com destaque do pico e tooltip escuro em pílula (alternável para gráfico de rosca) + chips clicáveis para filtro imediato.
  - **Execução & Orçamento:** medidor semicircular **radial segmentado** alternável entre quitação de faturas do mês e uso do teto orçamentário, com resumo de pago, saldo e em aberto.
  - **Central de Atenção (card escuro de destaque):** visão ao vivo de faturas pagas, contas vencidas/tetos excedidos, barras de comprometimento da renda e taxa de quitação, além de atalho rápido para pendências.
- **Bento Inferior:**
  - **Fluxo de Caixa (`CashFlowHero`):** saldo líquido do período (com breakdown de receitas do mês + saldo anterior) em barra horizontal multissegmentada (pago, pendente e livre) e micro-indicadores de entradas, saídas e taxa de poupança.
  - **Maiores Faturas & Composição (`TopExpensesCard`):** 3 blocos em tons pastel contando faturas **Fixas**, **Parceladas** e **Avulsas**, seguidos da lista rápida das maiores despesas com alternância de status (paga/aberta) em 1 clique.
  - **Evolução Semestral (`SemesterFlowCard`):** barras duplas arredondadas comparando receitas e faturas dos últimos 6 meses com média mensal trimestral.
- **Alertas e Blocos Detalhados:** avisos proativos de faturas prestes a vencer/atrasadas com troca rápida de dia e quitação (`UpcomingBillsAlert`), avisos de receitas prestes a receber ou vencendo hoje — liquidadas automaticamente no dia do vencimento (`UpcomingIncomesAlert`), **Mapa de Parcelamentos & Alívio Mensal** (`InstallmentsTimelineCard`) projetando compromissos nos próximos 6/12 meses e quando cada parcela libera orçamento, monitoramento de tetos por categoria (`BudgetMonitoringWidget`), movimentação por conta (`AccountsBalanceCard`) e gestão de pastas (`FoldersSummaryCard`).

### 2. Faturas, Receitas, Compras Futuras & Metas
- **Faturas (`TransactionsTable`):** gastos à vista, fixos (semanal/mensal/anual) e parcelados até 240x com projeção virtual `O(N)`, tooltip flutuante indicando até qual mês a fatura vai (`InvoiceEndMonthTooltip`), **importação de extratos/faturas em CSV e OFX** com detecção de duplicadas e categorização automática (`ImportStatementModal`), ações em lote (`/api/transactions/bulk`), **Desfazer (Undo)** no toast ao excluir ou alterar status, anexos comprimidos com visualização segura via `Blob` URL, impressão/PDF e exportação CSV protegida contra *CSV Formula Injection*.
- **Novo Lançamento Inteligente (`NewTransactionModal`):** inicia novas faturas como **Pendente**, aceita formato brasileiro (`1.250,90`) e alternância **Total / Por parcela**, oferece sugestões rápidas do histórico, fluxo **Salvar e nova** e detecção automática de categoria com normalização de acentos, aprendizado por histórico e **palavras-chave editáveis por categoria** (`CategoriasTab`).
- **Assistente Financeiro Local (`FinanceBotWidget` & `src/lib/financeBot/`):** bot 100% client-side que consulta seus dados reais do período, simula impacto de compras/parcelamentos no fluxo de caixa, recomenda economias personalizadas e permite lançar despesas/receitas por texto (ex.: *"Gastei 45,90 no iFood no pix ontem"*, *"Parcelei 1200 em 6x notebook"*, *"Recebi 3500 salário"*).
- **Produtividade & Resiliência:** **Paleta de Comandos / Busca Global (`Ctrl+K`)** com acesso rápido ao Assistente, Calculadora e Notas, atalho `N` para nova fatura, persistência de aba, sub-aba de configurações e mês/período na URL, e **fila offline PWA** (`offlineQueue.ts`) enfileirando criações/edições/exclusões sem internet e sincronizando automaticamente ao reconectar.
- **Receitas (`IncomesTable`):** coleção separada (`incomes`), contabilização estrita na data de vencimento (`isIncomeDue`: `data <= hoje`), aviso + marcação automática como paga/recebida no dia em que vence (`getIncomesDueTodayToAutoPay`), status (*Recebido*, *A Receber*, *A Vencer*), edição inline e ações em lote (`/api/incomes/bulk`).
- **Compras Futuras (`FuturePurchases`):** simulador de impacto nos próximos 6 ou 12 meses com alerta de comprometimento >85% e conversão em fatura real em 1 clique.
- **Metas de Economia (`SavingsGoals`):** 6 desafios prontos (52 Semanas, 100 Envelopes, Reserva R$ 5.000, etc.) + criador personalizado (2 a 365 depósitos com precisão em centavos) e sorteio do próximo bloco.

### 3. Sincronização Multi-Dispositivo & Personalização
- **Sync automático entre computador e celular:** alterações em faturas, receitas, pastas, categorias, contas, orçamentos, preferências, notas, compras futuras, metas e perfil propagam-se automaticamente via `GET /api/sync` (polling leve a cada 10s com aba visível + checagem imediata em `focus`, `visibilitychange` e `online` + `keepalive` ao sair).
- **Personalização do Perfil (`PerfilTab` & `avatars.ts`):** upload de foto pessoal com corte/otimização automática ou escolha entre **8 avatares SVG vetoriais *full-bleed*** (*Ocean*, *Finanças*, *Executivo*, *VIP Gold*, *Criativo*, *Tech*, *Noite*, *Minimal*), preview ao vivo do **Cartão de Membro** com barra de completude do perfil e salvamento automático sem botão manual.
- **Paleta livre de Cor de Acento (`accentPalette.ts`):** 5 presets (*Ocean Teal*, *Esmeralda*, *Azul Petróleo*, *Bordô*, *Ocre Dourado*), 20 cores curadas e seletor HEX livre (`#RRGGBB`) gerando dinamicamente os 11 tons (`--accent-50` a `--accent-950`) e adaptando o cabeçalho atmosférico sem FOUC via [`public/theme-init.js`](public/theme-init.js).
- **Resiliência PWA & Conexão:** `lazyWithRetry` + `ErrorBoundary` + [`chunkRecovery.ts`](src/lib/chunkRecovery.ts) para recuperação automática após novos deploys, estratégia `NetworkFirst` no Service Worker e retry automático de erros `503` transitórios do banco de dados.

---

## Segurança e Conformidade

O projeto implementa e documenta **40 controles** cobrindo Segurança, LGPD, Direito do Consumidor e Operação em Produção. Consulte a matriz completa em [`docs/SECURITY_AND_COMPLIANCE.md`](docs/SECURITY_AND_COMPLIANCE.md) e a política de vulnerabilidades em [`SECURITY.md`](SECURITY.md).

- **Autenticação & Controle de Acesso:** `bcryptjs` (custo 12), senha forte (8–128 caracteres com letras e números), JWT `HS256` com `iss`/`aud`/`sub`/`jti` exigidos na verificação, checagem de `tokenVersion` no banco em **todas** as rotas, bloqueio persistente e atômico (`$inc`) contra força bruta no login, troca de senha, exclusão de conta e OTP (5 tentativas → 15 min), comparação dummy anti-timing, OTP CSPRNG de 6 dígitos vinculado ao `userId`, isolamento estrito por `userId` (zero IDOR) e modo opcional `SINGLE_OWNER_ONLY=true`.
- **Proteção de Dados & APIs:** HTTPS/HSTS (`preload`), CSP completa na Vercel (`vercel.json`) e Helmet no Express, `Cache-Control: no-store` em todas as APIs, rate limiting universal (Express e Vercel com limite rígido de entradas em memória), sanitização recursiva com trava de profundidade contra NoSQL Injection e Prototype Pollution (`stripMongoOperators`), validação estrita de ObjectId (24 hex), criptografia opcional **AES-256-GCM** (`DATA_ENCRYPTION_KEY`) para telefone/bio/ocupação/notas, `select: false` nos campos sensíveis do `UserModel` e limpeza integral do `localStorage` (incluindo chaves de fallback e fila offline) e `sessionStorage` do chat ao sair (`clearSession()`).
- **LGPD, Cookies & Consumidor:** páginas públicas indexáveis (`/sobre`, `/privacidade`, `/cookies`, `/termos`), consentimento opt-in explícito no cadastro (`acceptedTerms === true`) com registro de versão/timestamp, banner e central granular de cookies (`CookieConsentBanner`) bloqueando o Google AdSense e mantendo o **Microsoft Clarity** em **Consent Mode V2** (`analytics_Storage: 'denied'`) até opt-in explícito, exportação de portabilidade em JSON e **exclusão definitiva de conta e dados** (`DELETE /api/auth/account`).
- **Produção & Auditoria:** logs seguros sem PII e eventos estruturados de segurança (`api/_lib/logger.ts`), reconexão resiliente com retry automático no MongoDB (`api/_lib/db.ts`), script de backup automatizado com retenção (`npm run db:backup`), pipeline de CI + auditoria semanal de dependências (`.github/workflows/security-ci.yml`) e `0 vulnerabilities` no `npm audit` (produção e desenvolvimento, com `overrides` para `glob` e `minimatch`).

---

## Arquitetura

```mermaid
flowchart TB
    subgraph Frontend["Frontend (React 19 + TypeScript strict + Vite 8 + PWA)"]
        App["App.tsx (Hero Atmosférico + Top Pill Nav · lazyWithRetry · ErrorBoundary)"]
        Sync["useRealtimeSync (GET /api/sync diferencial Desktop ↔ Mobile)"]
        Views["Dashboard · Faturas · Receitas · Compras · Metas · Configurações"]
        Bot["Assistente Financeiro (Bot 100% Local · NLP + Simulações + Lançamento)"]
        Legal["Páginas Públicas (/sobre · /privacidade · /cookies · /termos) + Consentimento"]
        Cache[("LocalStorage / SessionStorage\n(escopado por userId, limpo no logout)")]
        App --> Views
        App --> Bot
        App --> Sync
        App --> Legal
        Views <--> Cache
        Bot <--> Cache
        Sync <--> Cache
    end

    subgraph Backend["Backend (Express 5 + 12 Vercel Serverless Functions)"]
        Express["server.ts + server/routes/* + middleware/auth.ts"]
        Vercel["api/*.ts (requireAuthenticatedSession)"]
        Services["api/_lib/services.ts + http.ts (Fonte Única)"]
        Core["api/_lib/ (auth · crypto · db · logger · models · validators · emailService)"]
        Express --> Services
        Vercel --> Services
        Services --> Core
    end

    subgraph Database["Persistência"]
        Mongo[("MongoDB / Atlas\n11 Coleções + Índices Compostos")]
    end

    Views -- "REST API (JSON + JWT HS256 Bearer)" --> Express
    Sync -- "GET /api/sync (no-store)" --> Vercel
    Core <--> Mongo
```

---

## Banco de Dados

Schemas, transformações `toJSON` (com decriptação transparente opcional) e índices compostos definidos em [`api/_lib/models.ts`](api/_lib/models.ts):

| Coleção | Finalidade | Índices Principais |
| :--- | :--- | :--- |
| `users` | Conta, perfil, `tokenVersion`, lockout de login (`failedLoginAttempts`, `lockUntil`), OTP e consentimento (`termsAcceptedAt`, `privacyPolicyVersion`) | `email` (único) |
| `transactions` | Faturas e despesas (à vista, fixas e parceladas) | `userId+date`, `userId+type+date`, `userId+isPaid+date`, `userId+group`, `userId+recurrence` |
| `incomes` | Receitas e entradas (separadas das faturas) | `userId+date`, `userId+isPaid+date`, `userId+group`, `userId+recurrence` |
| `folders` | Pastas/projetos sincronizados com cor personalizada | `userId+name` (único) |
| `categories` | Categorias personalizadas (cor, ícone, ordem e palavras-chave) | `userId+categoryId` (único), `userId+order+label` |
| `accounts` | Contas bancárias, cartões e meios de pagamento | `userId+accountId` (único), `userId+order+label` |
| `budgets` | Tetos mensais por categoria | `userId+categoryKey+period` (único) |
| `preferences` | Moeda, cor de acento (preset ou `#rrggbb`), privacidade, alertas e timeouts | `userId` (único) |
| `notes` | Bloco de notas financeiras (suporta AES-256-GCM em `content`) | `userId+pinned+updatedAt` |
| `futurepurchases` | Compras planejadas e simulação | `userId+targetDate+createdAt` |
| `savingsgoals` | Tabelas de metas de economia e blocos marcados | `userId+createdAt` |

---

## Estrutura de Diretórios

```text
Financas/
├── .github/workflows/security-ci.yml    # CI: lint, testes, build e npm audit semanal
├── docs/SECURITY_AND_COMPLIANCE.md      # Matriz completa de conformidade (40 controles)
├── SECURITY.md                          # Política de segurança, SLAs e resposta a incidentes
├── public/
│   ├── ads.txt                          # Declaração autorizada de publicidade (AdSense)
│   ├── favicon.ico / favicon.svg / favicon*.png / apple-touch-icon.png # Ícones multi-resolução do app e PWA
│   └── theme-init.js                    # Script CSP-safe pré-render (tema + escala de acento)
├── api/                                 # 12 funções serverless (Vercel) e núcleo compartilhado
│   ├── _lib/
│   │   ├── __tests__/                   # auth.test.ts, db.test.ts, security.test.ts, validators.test.ts
│   │   ├── models/ + models.ts          # 11 coleções Mongoose modularizadas por domínio (barrel ESM)
│   │   ├── services/ + services.ts      # Regras de negócio modularizadas por domínio + CRUD compartilhado
│   │   ├── validators/ + validators.ts  # Whitelists, senha forte, ObjectId estrito e URLs seguras
│   │   ├── auth.ts                      # JWT HS256 (iss/aud/sub/jti), verifyActiveSession, OTP HMAC
│   │   ├── crypto.ts                    # Criptografia autenticada AES-256-GCM opcional por campo
│   │   ├── db.ts                        # Conexão MongoDB resiliente (reconexão/retry) e stripMongoOperators
│   │   ├── emailService.ts              # Envio de OTP sem vazar PII nos logs (Resend / SMTP)
│   │   ├── http.ts                      # Headers, rate limit serverless e requireAuthenticatedSession
│   │   └── logger.ts                    # Mascaramento de e-mail, redação e telemetria de segurança
│   ├── auth/[action].ts                 # register, login, verify, profile, change-password, logout-all, account, OTP
│   ├── sync.ts                          # Endpoint leve GET /api/sync (impressões digitais por domínio)
│   └── accounts.ts · budgets.ts · categories.ts · folders.ts · future-purchases.ts
│       incomes.ts · notes.ts · preferences.ts · savings-goals.ts · transactions.ts
├── server/                              # Rotas e middlewares do servidor Express 5
├── scripts/                             # backupDatabase.ts, exportAllToDB.ts, exportCategoriesToDB.ts
├── src/
│   ├── components/
│   │   ├── auth/ · header/ · layout/    # Fluxos de autenticação, cabeçalho, CommandPalette (Ctrl+K) e shell
│   │   ├── dashboard/                   # KPIs, charts/, CashFlowHero, InstallmentsTimelineCard, Alertas
│   │   ├── planning/ · savings/         # Subcomponentes de Compras Futuras e Metas de Economia
│   │   ├── settings/                    # Controller + abas (Perfil, Aparência, Categorias com keywords, Contas, Orçamentos, Segurança, Dados)
│   │   ├── tables/                      # Linhas/cards desktop & mobile, ImportStatementModal (CSV/OFX), PayoffDebtModal, Paginação
│   │   ├── transaction-modal/           # Modal modular de nova fatura/receita
│   │   ├── FinanceBotWidget.tsx         # Chat interativo do Assistente Financeiro (100% local)
│   │   └── ui/                          # AdSlot, CookieConsentBanner, CustomSelect, ErrorBoundary, InvoiceEndMonthTooltip
│   ├── hooks/                           # useTransactions (undo + offline queue), useRealtimeSync, useAppNavigation/Period (URL), etc.
│   ├── lib/                             # settings/, financeBot/, clarity, dateUtils, categoryDetection, statementImport, installmentsTimeline, offlineQueue, etc.
│   ├── App.tsx · index.css · main.tsx · types.ts
├── server.ts · vercel.json · vite.config.ts · tsconfig.json · package.json
```

---

## Referência da API

Todas as rotas protegidas exigem `Authorization: Bearer <token>` (JWT `HS256` com `tokenVersion` validado no banco).

### Autenticação, Sessão & Conta (`/api/auth`)
| Método | Endpoint | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Público | Cria nova conta com senha forte, aceite de termos e seed inicial |
| `POST` | `/api/auth/login` | Público | Autentica usuário (com lockout persistente e proteção anti-timing) |
| `GET` | `/api/auth/verify` | Sim | Valida token atual e `tokenVersion` |
| `GET` / `PUT` / `PATCH` | `/api/auth/profile` | Sim | Consulta ou atualiza perfil (com AES-256-GCM opcional) |
| `POST` | `/api/auth/change-password` | Sim | Altera senha atual e revoga outras sessões ativas |
| `POST` | `/api/auth/logout-all` | Sim | Incrementa `tokenVersion` e desconecta todos os dispositivos |
| `DELETE` | `/api/auth/account` | Sim | Exclui definitivamente conta e todas as 11 coleções (LGPD Art. 18, VI) |
| `POST` | `/api/auth/forgot-password` | Público | Envia código OTP de 6 dígitos (cooldown de 60s) |
| `POST` | `/api/auth/reset-password` | Público | Valida OTP, redefine senha forte e revoga tokens anteriores |

### Sincronização, Faturas, Receitas & Workspace
| Método | Endpoint | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/sync` | Sim | Retorna versões por domínio para sincronização automática entre dispositivos |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/transactions` e `/:id` | Sim | CRUD de faturas/despesas |
| `POST` / `PATCH` / `DELETE` | `/api/transactions/bulk` | Sim | Operações em lote em faturas |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/incomes` e `/:id` | Sim | CRUD de receitas/entradas |
| `POST` / `PATCH` / `DELETE` | `/api/incomes/bulk` | Sim | Operações em lote em receitas |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/folders` e `/:name` | Sim | Gestão de pastas com renomeação em cascata |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/future-purchases` e `/:id` | Sim | Compras planejadas e simulação |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/savings-goals` e `/:id` | Sim | Metas de economia e blocos |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/notes` e `/:id` | Sim | Bloco de notas financeiras |
| `GET` / `POST` / `DELETE` | `/api/categories`, `/api/accounts`, `/api/budgets` | Sim | Categorias, contas e tetos orçamentários |
| `GET` / `PUT` / `POST` | `/api/preferences` | Sim | Preferências visuais, paleta de acento, moeda e sessão |

---

## Testes Automatizados

A suíte utiliza **Vitest** e cobre **27 arquivos (172 testes)**:

```bash
npm test
```

- **Backend & Segurança (`api/_lib/__tests__/`):** `auth.test.ts`, `db.test.ts` (reconexão após ociosidade e retry automático de conexão), `validators.test.ts` e `security.test.ts` (NoSQL injection, limite de profundidade, prototype pollution, ObjectId estrito, força de senha, AES-256-GCM, mascaramento de logs, JWT claims, OTP vinculado ao `userId`, rate limiting e integridade de sync de configurações/orçamentos).
- **Frontend & Mobile (`src/lib/__tests__/`):** `financeBot.test.ts`, `passwordManager.test.ts`, `nativeApiAndAdsense.test.ts`, `sessionAndProfile.test.ts`, `clarity.test.ts`, `dateUtils.test.ts`, `transactionOccurrences.test.ts`, `categoryDetection.test.ts`, `statementImport.test.ts`, `installmentsTimeline.test.ts`, `offlineQueue.test.ts`, `transactionFormHelpers.test.ts`, `chartDataHelpers.test.ts`, `sync.test.ts`, `consent.test.ts`, `accentPalette.test.ts`, `adsense.test.ts`, `avatars.test.ts`, `chunkRecovery.test.ts`, `futurePurchases.test.ts`, `safeLinks.test.ts`, `savingsGoals.test.ts` e `utils.test.ts`.

---

## Deploy em Produção

### Servidor Node.js (VPS / Render / Railway / Fly.io)
```bash
npm ci
npm run build
npm start
```

### Vercel (Frontend PWA + 12 Serverless Functions)
1. Importe o repositório na Vercel.
2. Configure `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL` e opcionalmente `DATA_ENCRYPTION_KEY`, `RESEND_API_KEY`, `VITE_CLARITY_PROJECT_ID`, `VITE_PROVIDER_*` e `VITE_ADSENSE_*`.
3. Headers de segurança (incluindo `Content-Security-Policy` e `HSTS`), `Cache-Control` e rewrites de API/rotas legais (`/sobre`, `/privacidade`, `/cookies`, `/termos`) já estão configurados em [`vercel.json`](vercel.json).

### Android APK (Build Automático via GitHub Actions)
O repositório está configurado com **Capacitor 9** ([`capacitor.config.ts`](capacitor.config.ts) + [`scripts/prepareAndroidBuild.ts`](scripts/prepareAndroidBuild.ts)) e workflow automático em [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml):

- **Bundle embarcado offline-first:** o APK carrega a interface diretamente do pacote local (abertura instantânea e suporte à fila offline) consumindo a API em produção via `VITE_API_BASE_URL` (`https://www.osfinance.com.br`, personalizável via variável `ANDROID_APP_URL`).
- **UX nativa Android & Gerenciador de Senhas:** suporte completo a Edge-to-Edge / Safe Areas (`@capacitor/status-bar`), SplashScreen sem flash (`@capacitor/splash-screen`), gestão de teclado (`@capacitor/keyboard`), botão/gesto Voltar inteligente (`@capacitor/app`), feedback háptico (`@capacitor/haptics`), ícones adaptativos com zona segura de 18%, ressincronização automática ao retornar do segundo plano, desativação automática do Google AdSense no WebView nativo e **integração nativa ao Android Credential Manager** (`androidx.credentials`) + **Digital Asset Links** (`/.well-known/assetlinks.json`) para sincronização bidirecional de senhas com o Google Password Manager.
- **Publicação direta em Releases:** a cada push em `main`/`master`, tag `v*` ou disparo manual (*Actions → Build Android APK → Run workflow*), compila apenas o bundle web (`npm run build:web`), gera o `.apk` com Gradle paralelo e **publica/atualiza diretamente a GitHub Release** da versão atual (ex.: `v3.0.0`, marcada como *Latest*) com `.apk` e `SHA256SUMS.txt`.
- **Modo Release assinado com R8 (recomendado):** ao adicionar os 4 secrets no repositório (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` e `ANDROID_KEY_PASSWORD`), o workflow gera `Financas-v3.0.0-release.apk` minificado com R8 (`minifyEnabled` + `shrinkResources`) e atualizável por cima sem desinstalar (e `.aab` em tags `v*` ou marcando `build_aab`).

---

## Scripts Disponíveis

| Script | Comando | Finalidade |
| :--- | :--- | :--- |
| `npm run dev` | `tsx watch server.ts` | Desenvolvimento fullstack com hot-reload |
| `npm run lint` | `tsc --noEmit` | Verificação estática TypeScript (`strict: true`) |
| `npm test` | `vitest run` | Executa todos os testes (27 arquivos / 172 testes) |
| `npm run audit:prod` | `npm audit --omit=dev` | Auditoria de vulnerabilidades das dependências de produção |
| `npm run security:check` | `lint && test && audit:prod` | Validação completa de segurança e qualidade |
| `npm run build` | `vite build && esbuild ...` | Build de produção (`dist/` + `dist-server/server.cjs`) |
| `npm start` | `node dist-server/server.cjs --prod` | Inicia o servidor compilado em modo produção |
| `npm run android:prepare` | `tsx scripts/prepareAndroidBuild.ts` | Gera/sincroniza `./android` com versão, ícones, splash e hardening |
| `npm run android:sync` | `npx cap sync android` | Sincroniza assets e configurações com o projeto Android |
| `npm run db:backup` | `tsx scripts/backupDatabase.ts` | Gera snapshot JSON do MongoDB com rotação por retenção |
| `npm run db:export-categories` | `tsx scripts/exportCategoriesToDB.ts` | Exporta categorias padrão para `OWNER_EMAIL` |
| `npm run db:export-all` | `tsx scripts/exportAllToDB.ts` | Exportação completa para `OWNER_EMAIL` |
| `npm run clean` | `rm -rf dist dist-server server.js` | Remove artefatos de build |

---

## Licença

Distribuído sob a licença **MIT**.
