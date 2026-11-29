<div align="center">
  <img src="./public/favicon.svg" width="80" height="80" alt="Finanças Logo" />

  # Finanças

  **Plataforma fullstack (PWA) de controle financeiro pessoal: faturas, receitas, compras futuras, metas de economia e sincronização automática em nuvem.**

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
    <img src="https://img.shields.io/badge/TypeScript-7.0_(strict)-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript strict" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Express-5.3-18181b?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-16a34a?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Vitest-5.1_(47_testes)-65a30d?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
    <img src="https://img.shields.io/badge/licença-MIT-10b981?style=flat-square" alt="Licença MIT" />
  </p>
</div>

---

## Visão Geral

O **Finanças** é uma aplicação web fullstack (PWA) projetada para centralizar o acompanhamento de despesas, receitas, simulação de compras futuras e metas de poupança em uma interface limpa, acessível e responsiva.

O backend compartilha **uma única camada de serviços, validação e modelos** (`api/_lib/services.ts`, `validators.ts`, `models.ts`, `auth.ts`) entre o **servidor Express 5** (desenvolvimento local e deploy Node.js) e as **funções serverless na Vercel** (`api/*.ts`), garantindo comportamento idêntico nos dois ambientes.

> [!NOTE]
> **Performance, PWA e resiliência:**
> - **TypeScript `strict: true`** em todo o frontend, backend e scripts.
> - **Code-splitting resiliente:** módulos principais carregados via `lazyWithRetry` + `ErrorBoundary` com recuperação automática de chunks obsoletos após novos deploys (`chunkRecovery.ts` + `vite:preloadError`) e navegação `NetworkFirst` no Service Worker.
> - **Salvamento e sincronização automáticos:** alterações em perfil, aparência, categorias, contas, orçamentos e segurança são salvas instantaneamente em cache escopado por usuário e sincronizadas com o MongoDB com debounce, retry automático, `keepalive` ao fechar a aba e reenvio ao reconectar (`online` / `visibilitychange`).
> - **Projeção eficiente:** recorrências e parcelas são expandidas em $O(N)$ sem duplicar registros no banco, e tabelas montam apenas o layout ativo (desktop ou mobile via `useMediaQuery`).

---

## Funcionalidades

### 1. Painel Geral (Dashboard)
- **Fluxo de caixa consolidado (`CashFlowHero`):** acompanha receitas vencidas/recebidas, faturas do período, saldo líquido e taxa de poupança.
- **Indicadores e drill-down (`DashboardKPIs`):** comparativo percentual das faturas frente à média dos últimos 3 meses, volume pago vs. pendente e navegação direta com filtros aplicados (acessível via teclado).
- **Alertas acionáveis:**
  - `UpcomingBillsAlert`: destaca contas atrasadas, vencendo hoje ou nos próximos dias (antecedência configurável), com quitação em 1 clique.
  - `UpcomingIncomesAlert`: lista receitas já vencidas aguardando confirmação de recebimento.
- **Visualizações analíticas (`DashboardCharts`):** gráfico de rosca por categoria com filtro clicável e evolução semestral comparando receitas e despesas (Recharts), com eixos compactos adaptados à moeda ativa e ao Modo Privacidade.
- **Orçamentos, contas e pastas:** monitoramento de tetos mensais por categoria (`BudgetMonitoringWidget`), top 5 maiores despesas (`TopExpensesCard`), saldo líquido por conta (`AccountsBalanceCard`) e gestão de pastas com renomeação em cascata e confirmação de exclusão (`FoldersSummaryCard`).

### 2. Gestão de Faturas / Despesas
- **Tela dedicada (`TransactionsTable`):** controle exclusivo de despesas com renderização condicional de tabela (desktop/impressão) ou cartões compactos (mobile), reduzindo o DOM pela metade.
- **Lançamentos flexíveis:** gastos à vista, fixos (mensal, semanal ou anual) e parcelados (até 240x) com projeção virtual nos meses seguintes e chaves compostas (`id__date`) para ocorrências projetadas.
- **Ações em lote:** alteração coordenada do dia de vencimento, agrupamento em pastas (`FolderAssignModal`), marcação como pago/pendente e exclusão com modal de confirmação (`DeleteConfirmModal`), com poda automática de seleções ocultas por filtro.
- **Comprovantes e exportação:** upload com compressão JPEG client-side, visualização segura via `Blob` URL, edição inline com validação, impressão/PDF e exportação CSV protegida contra *CSV Formula Injection*.

### 3. Gestão de Receitas / Entradas
- **Coleção dedicada (`incomes`):** separação completa entre faturas e receitas no frontend (`IncomesTable`) e no MongoDB, com migração automática (memoizada) de dados legados.
- **Regra de vencimento (`isIncomeDue`):** receitas futuras só entram no saldo consolidado quando atingem a data prevista ou quando marcadas manualmente como recebidas.
- **Controles completos:** status diferenciados (*Recebido*, *A Receber*, *A Vencer*), edição inline (incluindo anexos e pastas), alteração rápida de data, ações em lote (`/api/incomes/bulk`) e exportação CSV segura.

### 4. Compras Futuras & Simulador de Impacto
- **Planejamento de aquisições (`FuturePurchases`):** cadastro de compras planejadas com valor, parcelamento, data alvo, categoria, conta, prioridade (*Alta*, *Média*, *Baixa*), link externo validado e observações.
- **Simulador de 6 ou 12 meses:** projeta despesas comprometidas junto às parcelas simuladas, calcula saldo livre médio e sinaliza meses com comprometimento acima de 85% da renda ou saldo negativo.
- **Conversão direta:** adie uma compra em `+1 mês`, ligue/desligue da simulação ou converta em fatura real em 1 clique (marcando como comprada apenas após confirmação).

### 5. Metas de Economia
- **6 modelos prontos (`SavingsGoals`):** Meta R$ 1.000 Rápida, Desafio das 52 Semanas, Reserva de R$ 5.000, Desafio dos 100 Envelopes, Meta R$ 10.000 e Desafio dos 200 Depósitos.
- **Criador personalizado:** gere tabelas de 2 a 365 blocos nos modos *Dividir Meta* (com aritmética exata em centavos, sem blocos zerados), *Valor Fixo* ou *Progressivo*.
- **Interação persistida na nuvem:** cliques nos blocos salvam automaticamente com debounce na coleção `savingsgoals`, com filtros, ordenação e sorteio do próximo depósito.

### 6. Personalização, Experiência & Salvamento Automático
- **Tema claro Cool-Slate e tema escuro:** alternância suave sem FOUC via script externo [`public/theme-init.js`](public/theme-init.js) compatível com CSP estrita (`script-src 'self'`).
- **Paleta completa de Cor de Acento (`accentPalette.ts`):** 5 temas destaque (*Índigo Real*, *Esmeralda*, *Ciano Neón*, *Rosa Elétrico*, *Âmbar Dourado*), grade curada com **20 cores** e **seletor livre (Color Picker + HEX `#RRGGBB`)** que gera dinamicamente os 11 tons (`--accent-50` a `--accent-950`) aplicados em botões, abas, destaques, iluminações e `theme-color`.
- **Configurações sem botão "Salvar":** todas as alterações em Perfil, Aparência, Moeda (`BRL`, `USD`, `EUR`, `GBP`), Modo Privacidade (`R$ •••••`), Categorias, Contas, Orçamentos e Segurança exibem status em tempo real (*Salvando no banco...*, *Salvo às HH:mm*, *Offline* ou botão de retry) e sincronizam automaticamente.
- **Utilitários e acessibilidade:** calculadora flutuante arrastável e bloco de notas sincronizado (`notes`) carregados sob demanda, avatares seguros (`preset:*`, upload comprimido ou URL HTTPS) e modais com ARIA, foco e fechamento por `Escape`/backdrop.

### 7. Segurança, Multiusuário, Google AdSense & Backup
- **Acesso multiusuário com isolamento por conta:** qualquer pessoa pode criar uma conta gratuita (`POST /api/auth/register`) com seed automático de categorias, contas e preferências; todos os documentos no MongoDB e o cache local são isolados por `userId`. Se desejar restringir a instância a um único proprietário, basta definir `SINGLE_OWNER_ONLY=true` e `OWNER_EMAIL`.
- **Estrutura pronta para Google AdSense:** páginas públicas acessíveis sem login (`/sobre`, `/privacidade` com transparência LGPD + Google AdSense e `/termos`), arquivo [`public/ads.txt`](public/ads.txt), componente [`AdSlot.tsx`](src/components/ui/AdSlot.tsx) carregado sob demanda apenas quando `VITE_ADSENSE_CLIENT` e os slots estão preenchidos, injeção automática da `<meta name="google-adsense-account">` no HTML e CSP adaptativa em [`server.ts`](server.ts).
- **Autenticação endurecida:** `bcryptjs` (salt 12), validação estrita de `Bearer`, algoritmo JWT `HS256` fixo, revogação imediata de sessões via `tokenVersion` após redefinição de senha, e códigos OTP gerados com `crypto.randomInt`, armazenados como hash HMAC-SHA256, verificados em tempo constante (`crypto.timingSafeEqual`), com cooldown de reenvio e bloqueio por tentativas — enviados via **Resend** ou **SMTP** sem expor o código no assunto do e-mail.
- **Proteções de API, headers e frontend:** `Helmet` com CSP explícita, headers de segurança na Vercel (`HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`), CORS estrito em produção (`FRONTEND_URL` / `ALLOWED_ORIGINS`), sanitização recursiva de operadores NoSQL e prototype pollution (`stripMongoOperators`), rate limiting (Express e Vercel), allowlist de payloads em [`api/_lib/validators.ts`](api/_lib/validators.ts) e isolamento do bundle do servidor em `dist-server/server.cjs` fora da pasta pública `dist/`.
- **Sessão e backup:** monitoramento de inatividade com modal regressivo (`InactivityWarningModal`) e exportação/importação completa em JSON sincronizada com o MongoDB.

---

## Arquitetura

```mermaid
flowchart TB
    subgraph Frontend["Frontend (React 19 + TypeScript strict + Vite 8 + PWA)"]
        App["App.tsx (lazyWithRetry + ErrorBoundary + Auto-Sync)"]
        Views["Dashboard · Faturas · Receitas · Compras · Metas · Configurações"]
        Hooks["useTransactions · useSettings · usePreferences · useMediaQuery"]
        Libs["accentPalette · avatars · chunkRecovery · dateUtils · safeLinks"]
        Cache[("LocalStorage\n(escopado por userId)")]
        App --> Views
        Views --> Hooks
        Views --> Libs
        Hooks <--> Cache
    end

    subgraph Backend["Backend (Express 5 + Vercel Serverless)"]
        Express["server.ts + server/routes/*"]
        Vercel["api/*.ts (Serverless Functions)"]
        Services["api/_lib/services.ts + http.ts (Fonte Única)"]
        Core["api/_lib/ (db · models · validators · auth · emailService)"]
        Express --> Services
        Vercel --> Services
        Services --> Core
    end

    subgraph Database["Persistência"]
        Mongo[("MongoDB / Atlas\n11 Coleções + Índices Compostos")]
    end

    Hooks -- "REST API (JSON + JWT HS256 Bearer)" --> Express
    Hooks -- "REST API (Produção Vercel)" --> Vercel
    Core <--> Mongo
```

---

## Banco de Dados

Todos os schemas, transformações `toJSON` e índices compostos estão centralizados em [`api/_lib/models.ts`](api/_lib/models.ts):

| Coleção | Finalidade | Índices Principais |
| :--- | :--- | :--- |
| `users` | Conta, perfil, `tokenVersion` e controle de OTP (`resetCodeAttempts`, `resetCodeLastSentAt`) | `email` (único) |
| `transactions` | Faturas e despesas (à vista, fixas e parceladas) | `userId+date`, `userId+type+date`, `userId+isPaid+date`, `userId+group`, `userId+recurrence` |
| `incomes` | Receitas e entradas (separadas das faturas) | `userId+date`, `userId+isPaid+date`, `userId+group`, `userId+recurrence` |
| `folders` | Pastas/projetos sincronizados com cor personalizada | `userId+name` (único) |
| `categories` | Categorias personalizadas (cor, ícone, ordem e palavras-chave) | `userId+categoryId` (único), `userId+order+label` |
| `accounts` | Contas bancárias, cartões e meios de pagamento | `userId+accountId` (único), `userId+order+label` |
| `budgets` | Tetos mensais por categoria | `userId+categoryKey+period` (único) |
| `preferences` | Moeda, cor de acento (preset ou `#rrggbb`), privacidade, alertas e timeouts | `userId` (único) |
| `notes` | Bloco de notas financeiras | `userId+pinned+updatedAt` |
| `futurepurchases` | Compras planejadas e simulação | `userId+targetDate+priority`, `userId+targetDate+createdAt` |
| `savingsgoals` | Tabelas de metas de economia e blocos marcados | `userId+createdAt` |

---

## Estrutura de Diretórios

```text
Financas/
├── public/
│   ├── favicon.svg / favicon.png        # Ícones do app e PWA (incl. maskable 512x512)
│   └── theme-init.js                    # Script CSP-safe pré-render (tema + escala de acento)
├── api/                                 # Funções serverless (Vercel) e núcleo compartilhado
│   ├── _lib/
│   │   ├── __tests__/                   # auth.test.ts e validators.test.ts
│   │   ├── auth.ts                      # JWT HS256, Bearer estrito, HMAC OTP, tokenVersion e OWNER_EMAIL
│   │   ├── db.ts                        # Conexão MongoDB serverless-safe e stripMongoOperators
│   │   ├── emailService.ts              # Envio de OTP com timeout (Resend / SMTP)
│   │   ├── http.ts                      # Headers de segurança, rate limit e tratamento de erros na Vercel
│   │   ├── incomes.ts                   # Migração memoizada de receitas legadas
│   │   ├── initialUserData.ts           # Seed atômico ($setOnInsert) de categorias, contas e preferências
│   │   ├── models.ts                    # Definição das 11 coleções Mongoose + índices compostos
│   │   ├── services.ts                  # Regras de negócio compartilhadas entre Express e Vercel
│   │   └── validators.ts                # Whitelist, allowlist de URLs/anexos/hex e sanitização
│   ├── auth/[action].ts                 # Login, registro (403), verify, profile e OTP
│   ├── accounts.ts · budgets.ts · categories.ts · folders.ts
│   ├── future-purchases.ts · incomes.ts · notes.ts · preferences.ts
│   └── savings-goals.ts · transactions.ts
├── server/                              # Rotas e middlewares do servidor Express 5
│   ├── middleware/auth.ts
│   └── routes/                          # auth, folders, incomes, settings, transactions, workspace
├── scripts/                             # Utilitários CLI restritos a OWNER_EMAIL (exportAllToDB, exportCategoriesToDB)
├── src/
│   ├── components/
│   │   ├── dashboard/                   # Widgets e gráficos do Painel Geral
│   │   ├── settings/                    # Abas (Perfil, Aparência, Categorias, Contas, Orçamentos, Segurança, Dados)
│   │   ├── tables/                      # DeleteConfirmModal, FolderAssignModal, TablePagination
│   │   ├── ui/                          # CustomSelect, ErrorBoundary (com recuperação de chunks)
│   │   └── *.tsx                        # Auth, Dashboard, TransactionsTable, IncomesTable, Header, etc.
│   ├── hooks/
│   │   ├── useMediaQuery.ts             # Renderização condicional desktop/mobile
│   │   └── useTransactions.ts           # Estado de despesas/receitas, bulk e pastas
│   ├── lib/
│   │   ├── __tests__/                   # 8 suítes de testes unitários do frontend
│   │   ├── accentPalette.ts             # Paleta de 20 cores + geração dinâmica de 11 tons HEX
│   │   ├── avatars.ts                   # Registro seguro de presets (preset:*) e validação de src
│   │   ├── chunkRecovery.ts             # lazyWithRetry e recuperação automática pós-deploy
│   │   ├── dateUtils.ts                 # Projeção O(N), chaves compostas, isIncomeDue e ajuste de datas
│   │   ├── safeLinks.ts                 # Validação de URLs/imagens, Blob preview e CSV seguro
│   │   ├── settings.ts                  # Auto-save, fila de sincronização, status reativo e backup JSON
│   │   └── *.ts                         # constants, folders, futurePurchases, imageUtils, notes, savingsGoals, session, utils
│   ├── App.tsx
│   ├── index.css                        # Tailwind v4 + tokens Cool-Slate (claro) e escuro
│   ├── main.tsx                         # Listeners globais de recuperação de chunks/CSS
│   └── types.ts
├── server.ts                            # Servidor Express 5 + Helmet CSP + Vite dev / static prod
├── vercel.json                          # Headers de segurança, Cache-Control e rewrites serverless
├── vite.config.ts                       # Vite 8, Tailwind v4 e vite-plugin-pwa (NetworkFirst)
├── tsconfig.json                        # TypeScript strict: true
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
   | `SINGLE_OWNER_ONLY` | Não | Se `true`, restringe login/cadastro apenas ao `OWNER_EMAIL` (padrão: `false`, multiusuário aberto). |
   | `OWNER_EMAIL` | Opcional | Usado por scripts CLI e quando `SINGLE_OWNER_ONLY=true`. |
   | `JWT_SECRET` | Sim (produção) | Chave secreta usada para assinar e verificar tokens JWT (`HS256`) e hashes HMAC de OTP. |
   | `MONGODB_URI` | Sim | String de conexão do MongoDB local ou Atlas. |
   | `FRONTEND_URL` | Produção | Origem principal permitida pelo CORS. |
   | `ALLOWED_ORIGINS` | Opcional | Lista separada por vírgula de origens extras permitidas no CORS. |
   | `VITE_ADSENSE_CLIENT` | Opcional | Publisher ID do Google AdSense (`ca-pub-XXXXXXXXXXXXXXXX`). Quando vazio, nenhum anúncio é carregado. |
   | `VITE_ADSENSE_SLOT_FOOTER`, `VITE_ADSENSE_SLOT_PUBLIC` | Opcional | IDs dos blocos de anúncio do Google AdSense para rodapé e páginas públicas. |
   | `VITE_ADSENSE_TEST_MODE` | Opcional | Ativa `data-adtest="on"` em ambientes de teste. |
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

Todas as rotas protegidas exigem o cabeçalho `Authorization: Bearer <token>` (JWT `HS256` válido com `tokenVersion` ativo e e-mail igual a `OWNER_EMAIL`). Falhas de autenticação retornam `401`.

### Autenticação & Perfil (`/api/auth`)
| Método | Endpoint | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Público | Cria nova conta com seed inicial de categorias/contas/preferências (retorna `403` se `SINGLE_OWNER_ONLY=true`) |
| `POST` | `/api/auth/login` | Público | Autentica o usuário e retorna JWT + dados da conta |
| `GET` | `/api/auth/verify` | Sim | Valida o token atual e `tokenVersion` |
| `GET` / `PUT` / `PATCH` | `/api/auth/profile` | Sim | Consulta ou atualiza nome, cargo, telefone, bio e avatar (`preset:*`, raster ou HTTPS) |
| `POST` | `/api/auth/forgot-password` | Público | Gera e envia código OTP de 6 dígitos (com cooldown) para o e-mail cadastrado |
| `POST` | `/api/auth/reset-password` | Público | Valida OTP (com limite de tentativas), redefine senha e incrementa `tokenVersion` |

### Faturas (`/api/transactions`) e Receitas (`/api/incomes`)
| Método | Endpoint | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/transactions` · `/api/incomes` | Sim | Lista registros do usuário (com migração automática em `/api/incomes`) |
| `POST` | `/api/transactions` · `/api/incomes` | Sim | Cria um novo lançamento validado por whitelist |
| `PUT` | `/api/transactions/:id` · `/api/incomes/:id` | Sim | Atualiza um registro específico |
| `DELETE` | `/api/transactions/:id` · `/api/incomes/:id` | Sim | Remove o registro e sua série recorrente associada (`isRecurringSeriesId`) |
| `POST` / `PATCH` / `DELETE` | `/api/transactions/bulk` · `/api/incomes/bulk` | Sim | Importação, atualização ou exclusão em lote (`GET` retorna `405`) |

### Pastas, Planejamento, Metas, Notas & Configurações
| Método | Endpoint | Auth | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/folders` e `/api/folders/:name` | Sim | Lista, cria, renomeia em cascata (preservando cor) ou exclui pastas |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/future-purchases` e `/:id` | Sim | CRUD de compras planejadas e simulação |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/savings-goals` e `/:id` | Sim | CRUD de metas de economia e depósitos por bloco |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/notes` e `/:id` | Sim | CRUD do bloco de notas financeiras |
| `GET` / `POST` / `DELETE` | `/api/categories`, `/sync`, `/:categoryId` | Sim | Gestão e sincronização de categorias |
| `GET` / `POST` / `DELETE` | `/api/accounts`, `/sync`, `/:accountId` | Sim | Gestão e sincronização de contas/cartões |
| `GET` / `POST` | `/api/budgets` e `/api/budgets/sync` | Sim | Gestão e sincronização de tetos orçamentários |
| `GET` / `PUT` / `POST` | `/api/preferences` | Sim | Sincronização de preferências visuais, cor de acento (preset ou HEX), moeda e sessão |

---

## Testes Automatizados

A suíte utiliza **Vitest** e cobre atualmente **11 arquivos (47 testes)**:

```bash
npm test
```

- [`api/_lib/__tests__/auth.test.ts`](api/_lib/__tests__/auth.test.ts): modo multiusuário padrão, trava opcional `SINGLE_OWNER_ONLY=true`, esquema `Bearer` estrito, algoritmo `HS256`, hash HMAC-SHA256 de OTP e validação de `tokenVersion`.
- [`api/_lib/__tests__/validators.test.ts`](api/_lib/__tests__/validators.test.ts): sanitização de lançamentos (incluindo formato `1.500,50`), notas, compras futuras, preferências (presets e HEX), perfil (`preset:*`), anexos, metas de economia, `isRecurringSeriesId` e remoção de operadores NoSQL.
- [`src/lib/__tests__/accentPalette.test.ts`](src/lib/__tests__/accentPalette.test.ts): validação de temas nomeados/HEX e geração da escala de 11 tons (`--accent-50` a `--accent-950`).
- [`src/lib/__tests__/adsense.test.ts`](src/lib/__tests__/adsense.test.ts): validação de Publisher ID / Slot IDs do Google AdSense e resolução das rotas públicas (`/sobre`, `/privacidade`, `/termos`).
- [`src/lib/__tests__/avatars.test.ts`](src/lib/__tests__/avatars.test.ts): normalização de presets legados e bloqueio de XSS/SVG arbitrário em avatares.
- [`src/lib/__tests__/chunkRecovery.test.ts`](src/lib/__tests__/chunkRecovery.test.ts): detecção cross-browser de falhas de importação dinâmica e CSS pré-carregado após deploys.
- [`src/lib/__tests__/dateUtils.test.ts`](src/lib/__tests__/dateUtils.test.ts): `isIncomeDue`, projeções fixas/parceladas/semanais/anuais (`getOccurrences`), deduplicação $O(N)$, `getTransactionKey`, `addMonthsToDateString` e meses curtos/bissextos.
- [`src/lib/__tests__/futurePurchases.test.ts`](src/lib/__tests__/futurePurchases.test.ts): projeção mensal de saldo livre antes e após compras parceladas simuladas.
- [`src/lib/__tests__/safeLinks.test.ts`](src/lib/__tests__/safeLinks.test.ts): bloqueio de SVG/HTML/XSS em imagens base64, validação de URLs externas e proteção contra *CSV Formula Injection*.
- [`src/lib/__tests__/savingsGoals.test.ts`](src/lib/__tests__/savingsGoals.test.ts): geração exata em centavos sem blocos `R$ 0,00`, estatísticas de progresso e integridade dos 6 templates oficiais.
- [`src/lib/__tests__/utils.test.ts`](src/lib/__tests__/utils.test.ts): símbolos multimoeda, formatação compacta (`k`/`M`), tratamento de `NaN`/`Infinity` e datas ISO locais.

---

## Deploy em Produção

### Servidor Node.js (VPS / Render / Railway / Fly.io)
```bash
npm ci
npm run build
npm start
```
- `npm run build` gera o frontend PWA em `dist/` e o bundle isolado do servidor Express em `dist-server/server.cjs` (sem expor código do servidor nem sourcemaps na pasta pública).
- `npm start` executa `node dist-server/server.cjs --prod` (compatível com Linux, macOS e Windows).

### Vercel (Frontend estático + Serverless Functions)
1. Importe o repositório na Vercel.
2. Configure as variáveis de ambiente obrigatórias (`OWNER_EMAIL`, `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL` e opcionalmente `RESEND_API_KEY`).
3. Os headers de segurança, `Cache-Control` (`no-cache` em `/` e arquivos de boot do PWA; `immutable` em `/assets/*`) e rewrites de `api/*.ts` já estão configurados em [`vercel.json`](vercel.json).

---

## Scripts Disponíveis

| Script | Comando | Finalidade |
| :--- | :--- | :--- |
| `npm run dev` | `tsx watch server.ts` | Desenvolvimento fullstack com hot-reload |
| `npm run lint` | `tsc --noEmit` | Verificação estática TypeScript (`strict: true`) |
| `npm test` | `vitest run` | Executa todos os testes unitários (10 arquivos / 45 testes) |
| `npm run build` | `vite build && esbuild ...` | Build de produção (`dist/` + `dist-server/server.cjs`) |
| `npm start` | `node dist-server/server.cjs --prod` | Inicia o servidor compilado em modo produção |
| `npm run preview` | `vite preview` | Pré-visualização local do build estático |
| `npm run db:export-categories` | `tsx scripts/exportCategoriesToDB.ts` | Exporta categorias padrão para `OWNER_EMAIL` |
| `npm run db:export-all` | `tsx scripts/exportAllToDB.ts` | Exportação completa para `OWNER_EMAIL` |
| `npm run clean` | `rm -rf dist dist-server server.js` | Remove artefatos de build |

---

## Licença

Distribuído sob a licença **MIT**.
