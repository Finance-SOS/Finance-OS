<div align="center">
  <img src="./public/favicon.svg" width="76" height="76" alt="Finanças Logo" />

  # Finanças

  **Plataforma fullstack (PWA) de controle financeiro pessoal com layout Bento Grid em vidro fosco, cabeçalho atmosférico Ocean Teal, sincronização automática entre dispositivos (Desktop ↔ Mobile) e conformidade completa de Segurança & LGPD.**

  <p>
    <a href="#novidades-da-v300">Novidades v3.0</a> ·
    <a href="#funcionalidades">Funcionalidades</a> ·
    <a href="#arquitetura">Arquitetura</a> ·
    <a href="#banco-de-dados">Banco de Dados</a> ·
    <a href="#como-executar">Como Executar</a> ·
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
    <img src="https://img.shields.io/badge/Vitest-5.1_(72_testes)-65a30d?style=flat-square&logo=vitest&logoColor=white" alt="Vitest 72 testes" />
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
- **Sincronização automática em tempo real entre dispositivos (Desktop ↔ Mobile):** novo endpoint leve `GET /api/sync` + motor [`useRealtimeSync`](src/hooks/useRealtimeSync.ts) que detecta alterações em segundos por impressão digital de cada domínio e atualiza silenciosamente apenas o que mudou — sem recarregar a página e protegido contra conflitos de edição local.
- **Resiliência MongoDB & Blindagem de Segurança/LGPD (40 controles):** reconexão imediata após ociosidade + retry automático em [`api/_lib/db.ts`](api/_lib/db.ts) e retry de `503` no frontend (eliminando falhas intermitentes na primeira requisição), revogação imediata de `tokenVersion` em todas as rotas, bloqueio persistente contra força bruta no login, criptografia opcional AES-256-GCM por campo sensível, logs seguros sem PII, CSP na Vercel, gestão granular de consentimento e cookies (opt-in estrito para AdSense), exclusão definitiva de conta (`DELETE /api/auth/account`), alteração autenticada de senha, revogação global de sessões, script de backup automatizado, CI de segurança e **0 vulnerabilidades** no `npm audit` (via `overrides` de `glob` e `minimatch`).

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
- **Alertas e Blocos Detalhados:** avisos proativos de faturas prestes a vencer/atrasadas com troca rápida de dia e quitação (`UpcomingBillsAlert`), avisos de receitas prestes a receber ou vencendo hoje — liquidadas automaticamente no dia do vencimento (`UpcomingIncomesAlert`), monitoramento de tetos por categoria (`BudgetMonitoringWidget`), movimentação por conta (`AccountsBalanceCard`) e gestão de pastas (`FoldersSummaryCard`).

### 2. Faturas, Receitas, Compras Futuras & Metas
- **Faturas (`TransactionsTable`):** gastos à vista, fixos (semanal/mensal/anual) e parcelados até 240x com projeção virtual `O(N)` e deduplicação de ocorrências concretas, ações em lote (`/api/transactions/bulk`), anexos comprimidos com visualização segura via `Blob` URL, impressão/PDF e exportação CSV protegida contra *CSV Formula Injection*.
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

- **Autenticação & Controle de Acesso:** `bcryptjs` (custo 12), senha forte (8–128 caracteres com letras e números), JWT `HS256` com `iss`/`aud`/`sub`/`jti`, verificação de `tokenVersion` no banco em **todas** as rotas, bloqueio persistente de força bruta no login (5 tentativas → 15 min), comparação dummy anti-timing, OTP CSPRNG de 6 dígitos vinculado ao `userId`, isolamento estrito por `userId` (zero IDOR) e modo opcional `SINGLE_OWNER_ONLY=true`.
- **Proteção de Dados & APIs:** HTTPS/HSTS (`preload`), CSP completa na Vercel (`vercel.json`) e Helmet no Express, `Cache-Control: no-store` em todas as APIs, rate limiting universal (Express e Vercel), sanitização recursiva com trava de profundidade contra NoSQL Injection e Prototype Pollution (`stripMongoOperators`), validação estrita de ObjectId (24 hex), criptografia opcional **AES-256-GCM** (`DATA_ENCRYPTION_KEY`) para telefone/bio/ocupação/notas, `select: false` nos campos sensíveis do `UserModel` e limpeza integral do `localStorage` ao sair (`clearSession()`).
- **LGPD, Cookies & Consumidor:** páginas públicas indexáveis (`/sobre`, `/privacidade`, `/cookies`, `/termos`), consentimento opt-in no cadastro com registro de versão/timestamp, banner e central granular de cookies (`CookieConsentBanner`) bloqueando o Google AdSense até opt-in explícito, exportação de portabilidade em JSON e **exclusão definitiva de conta e dados** (`DELETE /api/auth/account`).
- **Produção & Auditoria:** logs seguros sem PII e eventos estruturados de segurança (`api/_lib/logger.ts`), reconexão resiliente com retry automático no MongoDB (`api/_lib/db.ts`), script de backup automatizado com retenção (`npm run db:backup`), pipeline de CI + auditoria semanal de dependências (`.github/workflows/security-ci.yml`) e `0 vulnerabilities` no `npm audit` (produção e desenvolvimento, com `overrides` para `glob` e `minimatch`).

---

## Arquitetura

```mermaid
flowchart TB
    subgraph Frontend["Frontend (React 19 + TypeScript strict + Vite 8 + PWA)"]
        App["App.tsx (Hero Atmosférico + Top Pill Nav · lazyWithRetry · ErrorBoundary)"]
        Sync["useRealtimeSync (GET /api/sync diferencial Desktop ↔ Mobile)"]
        Views["Dashboard · Faturas · Receitas · Compras · Metas · Configurações"]
        Legal["Páginas Públicas (/sobre · /privacidade · /cookies · /termos) + Consentimento"]
        Cache[("LocalStorage\n(escopado por userId, limpo no logout)")]
        App --> Views
        App --> Sync
        App --> Legal
        Views <--> Cache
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
│   ├── favicon.svg / favicon.png        # Ícones do app e PWA
│   └── theme-init.js                    # Script CSP-safe pré-render (tema + escala de acento)
├── api/                                 # 12 funções serverless (Vercel) e núcleo compartilhado
│   ├── _lib/
│   │   ├── __tests__/                   # auth.test.ts, db.test.ts, security.test.ts, validators.test.ts
│   │   ├── auth.ts                      # JWT HS256 (iss/aud/sub/jti), verifyActiveSession, OTP HMAC
│   │   ├── crypto.ts                    # Criptografia autenticada AES-256-GCM opcional por campo
│   │   ├── db.ts                        # Conexão MongoDB resiliente (reconexão/retry) e stripMongoOperators
│   │   ├── emailService.ts              # Envio de OTP sem vazar PII nos logs (Resend / SMTP)
│   │   ├── http.ts                      # Headers, rate limit serverless e requireAuthenticatedSession
│   │   ├── logger.ts                    # Mascaramento de e-mail, redação e telemetria de segurança
│   │   ├── models.ts                    # 11 coleções Mongoose + select: false + toJSON seguro
│   │   ├── services.ts                  # Regras de negócio (auth, CRUD, sync, exclusão de conta)
│   │   └── validators.ts                # Whitelists, senha forte, ObjectId estrito e URLs seguras
│   ├── auth/[action].ts                 # register, login, verify, profile, change-password, logout-all, account, OTP
│   ├── sync.ts                          # Endpoint leve GET /api/sync (impressões digitais por domínio)
│   └── accounts.ts · budgets.ts · categories.ts · folders.ts · future-purchases.ts
│       incomes.ts · notes.ts · preferences.ts · savings-goals.ts · transactions.ts
├── server/                              # Rotas e middlewares do servidor Express 5
├── scripts/                             # backupDatabase.ts, exportAllToDB.ts, exportCategoriesToDB.ts
├── src/
│   ├── components/
│   │   ├── dashboard/                   # DashboardKPIs (Glass), VeloraTopBento, SemesterFlowCard, CashFlowHero, Alertas
│   │   ├── settings/                    # Abas: Perfil (8 avatares + Cartão de Membro), Aparência, Categorias, Contas, Orçamentos, Segurança, Dados
│   │   ├── tables/                      # DeleteConfirmModal, FolderAssignModal, TablePagination
│   │   ├── ui/                          # AdSlot, CookieConsentBanner, CustomSelect (default/glass), ErrorBoundary
│   │   └── *.tsx                        # Auth, Header (Top Pill Nav + Caixa + Notificações), Dashboard, PublicLegalPage, etc.
│   ├── hooks/                           # useTransactions (auto-pay + retry 503), useRealtimeSync, useMediaQuery
│   ├── lib/                             # dateUtils (Caixa/carryover/alertas), avatars (8 SVGs), sync, consent, accentPalette, etc.
│   ├── App.tsx · index.css · main.tsx · types.ts
├── server.ts · vercel.json · vite.config.ts · tsconfig.json · package.json
```

---

## Como Executar

### Pré-requisitos
- **Node.js** 18 ou superior (recomendado Node 22)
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

3. **Configure as variáveis de ambiente no `.env`:**

   | Variável | Obrigatória | Descrição |
   | :--- | :---: | :--- |
   | `PORT` | Não | Porta HTTP do servidor Express (padrão: `3000`). |
   | `MONGODB_URI` | Sim | String de conexão do MongoDB local ou Atlas. |
   | `JWT_SECRET` | Sim (produção) | Segredo forte (mín. 32 bytes — `openssl rand -hex 32`) para JWT (`HS256`) e OTP HMAC. |
   | `DATA_ENCRYPTION_KEY` | Opcional | Chave de 32 bytes (64 hex ou base64) para criptografia AES-256-GCM em camada de aplicação. |
   | `SINGLE_OWNER_ONLY` | Não | Se `true`, restringe login/cadastro apenas ao `OWNER_EMAIL` (padrão: `false`, multiusuário). |
   | `OWNER_EMAIL` | Opcional | Usado por scripts CLI e quando `SINGLE_OWNER_ONLY=true`. |
   | `FRONTEND_URL` / `ALLOWED_ORIGINS` | Produção | Origens autorizadas pelo CORS em produção. |
   | `RESEND_API_KEY` / `RESEND_FROM` | Opcional | Envio transacional de OTP via Resend (recomendado). |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Opcional | Alternativa de envio de OTP via SMTP. |
   | `VITE_ADSENSE_CLIENT`, `VITE_ADSENSE_SLOT_*` | Opcional | Configuração do Google AdSense (carregado apenas após consentimento opt-in). |
   | `VITE_PROVIDER_NAME`, `VITE_PROVIDER_DOC`, `VITE_SUPPORT_EMAIL`, `VITE_DPO_EMAIL` | Recomendado | Identificação do fornecedor e canal do DPO exibidos nas páginas legais públicas. |
   | `BACKUP_DIR` / `BACKUP_RETENTION_DAYS` | Opcional | Diretório e retenção (padrão: 14 dias) do script `npm run db:backup`. |

4. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse **`http://localhost:3000`**.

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

A suíte utiliza **Vitest** e cobre **15 arquivos (72 testes)**:

```bash
npm test
```

- **Backend & Segurança (`api/_lib/__tests__/`):** `auth.test.ts`, `db.test.ts` (reconexão após ociosidade e retry automático de conexão), `validators.test.ts` e `security.test.ts` (NoSQL injection, limite de profundidade, prototype pollution, ObjectId estrito, força de senha, AES-256-GCM, mascaramento de logs, JWT claims, OTP vinculado ao `userId` e rate limiting).
- **Frontend (`src/lib/__tests__/`):** `dateUtils.test.ts` (regra de vencimento de receitas, carryover de meses anteriores, cálculo de Caixa, alertas de vencimento/recebimento e auto-pay de receitas no dia), `sync.test.ts`, `consent.test.ts`, `accentPalette.test.ts`, `adsense.test.ts`, `avatars.test.ts`, `chunkRecovery.test.ts`, `futurePurchases.test.ts`, `safeLinks.test.ts`, `savingsGoals.test.ts` e `utils.test.ts`.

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
2. Configure `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL` e opcionalmente `DATA_ENCRYPTION_KEY`, `RESEND_API_KEY`, `VITE_PROVIDER_*` e `VITE_ADSENSE_*`.
3. Headers de segurança (incluindo `Content-Security-Policy` e `HSTS`), `Cache-Control` e rewrites de API/rotas legais (`/sobre`, `/privacidade`, `/cookies`, `/termos`) já estão configurados em [`vercel.json`](vercel.json).

---

## Scripts Disponíveis

| Script | Comando | Finalidade |
| :--- | :--- | :--- |
| `npm run dev` | `tsx watch server.ts` | Desenvolvimento fullstack com hot-reload |
| `npm run lint` | `tsc --noEmit` | Verificação estática TypeScript (`strict: true`) |
| `npm test` | `vitest run` | Executa todos os testes (15 arquivos / 72 testes) |
| `npm run audit:prod` | `npm audit --omit=dev` | Auditoria de vulnerabilidades das dependências de produção |
| `npm run security:check` | `lint && test && audit:prod` | Validação completa de segurança e qualidade |
| `npm run build` | `vite build && esbuild ...` | Build de produção (`dist/` + `dist-server/server.cjs`) |
| `npm start` | `node dist-server/server.cjs --prod` | Inicia o servidor compilado em modo produção |
| `npm run db:backup` | `tsx scripts/backupDatabase.ts` | Gera snapshot JSON do MongoDB com rotação por retenção |
| `npm run db:export-categories` | `tsx scripts/exportCategoriesToDB.ts` | Exporta categorias padrão para `OWNER_EMAIL` |
| `npm run db:export-all` | `tsx scripts/exportAllToDB.ts` | Exportação completa para `OWNER_EMAIL` |
| `npm run clean` | `rm -rf dist dist-server server.js` | Remove artefatos de build |

---

## Licença

Distribuído sob a licença **MIT**.
