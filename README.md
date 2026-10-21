# 💰 Planilha de Finanças Pessoal & Gestão Financeira

Uma aplicação web fullstack completa, moderna e responsiva para planejamento, acompanhamento de faturas e controle de fluxo de caixa pessoal. Projetada com foco em alta fidelidade visual, performance, segurança de sessão e facilidade de uso.

---

## ✨ Destaques e Funcionalidades

### 📊 Painel Executivo (Dashboard)
- **Balanço e Fluxo de Caixa Consolidado:** Acompanhamento em tempo real de Receitas Totais, Faturas do Mês, Saldo Líquido (Superávit/Déficit) e Taxa de Poupança com barra de progresso visual.
- **KPIs Executivos Inteligentes:**
  - *Total em Faturas* com comparativo percentual dinâmico em relação à média dos últimos 3 meses.
  - *Faturas Pendentes* e *Faturas Liquidadas* com indicador de quitação em percentual.
  - *Média Trimestral* de faturamento com cálculo de desvio monetário.
  - Drill-down interativo: clique em qualquer KPI para filtrar diretamente na tabela de lançamentos.
- **Gráficos Interativos (Recharts):**
  - **Rosca por Categoria:** Distribuição percentual com totalizadores centrais dinâmicos e chips clicáveis.
  - **Evolução Semestral:** Gráfico de barras duplas comparando Receitas vs Faturas ao longo dos últimos 6 meses.
- **Alertas de Vencimento:** Painel de aviso prévio com destaque para faturas atrasadas, que vencem hoje ou nos próximos 5 dias, com botão de quitação rápida com 1 clique.
- **Tetos & Orçamentos:** Acompanhamento do limite mensal autorizado por categoria e alerta visual de limite estourado.
- **Top 5 Maiores Despesas:** Destaque dos maiores compromissos financeiros do mês.

---

### 💳 Gestão de Lançamentos & Faturas
- **Controle Flexível:** Cadastro de despesas e receitas à vista, fixas mensais ou parceladas (ex: `1/12`).
- **Projeções Virtuais Automáticas:** Faturas fixas e parcelas futuras são projetadas automaticamente em meses posteriores sem duplicar dados no banco até serem editadas ou pagas.
- **Ações em Massa:** Exclusão em lote e alteração de status com suporte a rollback e cache local.
- **Filtros Avançados:** Filtre por mês/ano, período personalizado, status (Todas, Pagas, Pendentes) ou categorias.
- **Duplicação Rápida:** Clone faturas existentes com um clique para agilizar novos cadastros.

---

### 🎨 Personalização & Experiência Visual
- **Temas de Acento:** Escolha entre 5 esquemas de cores de destaque (*Índigo Real*, *Esmeralda*, *Ciano Neón*, *Rosa Elétrico* e *Âmbar Dourado*).
- **Modo Escuro / Claro:** Alternância suave com persistência automática no navegador.
- **Modo Privacidade (<kbd>P</kbd>):** Oculte todos os valores e saldos na tela substituindo-os por `R$ •••••••`, ideal para uso em público ou ambientes de trabalho.
- **Paleta de Cores Não-RGB:** Seletor com 24 cores refinadas divididas por grupos temáticos + código hexadecimal direto.
- **24 Ícones Temáticos:** Personalize categorias com ícones de alimentação, transporte, moradia, tecnologia, etc.
- **Multimoeda:** Suporte a formatação monetária em Real (`BRL - R$`), Dólar (`USD - $`), Euro (`EUR - €`) e Libra (`GBP - £`).
- **Calculadora Financeira Integrada:** Widget flutuante acessível para cálculos rápidos sem sair da planilha.

---

### 🛡️ Autenticação & Segurança Avançada
- **Criptografia e JWT:** Autenticação com senhas criptografadas via `bcryptjs` e tokens de acesso assinados.
- **Recuperação de Senha por E-mail:**
  - Envio de código OTP de 6 dígitos formatado em HTML premium.
  - Suporte nativo a **Gmail** (Senhas de Aplicativo), **Outlook**, **Brevo**, **AWS SES** ou qualquer provedor SMTP.
  - Fallback automático para modo de desenvolvimento/teste (Ethereal Email e log no terminal caso o SMTP não esteja configurado).
- **Telemetria e Inatividade de Sessão:**
  - Monitoramento contínuo de tempo conectado e última interação.
  - Bloqueio/logout automático por inatividade com contagem regressiva configurável (15 min, 30 min, 1h, etc.).
  - Proteção de cabeçalhos via **Helmet**, higienização contra injeção NoSQL e **Rate Limiting** para prevenir força bruta.

---

### 💾 Armazenamento & Backup
- **Exportação JSON:** Baixe um arquivo `.json` seguro contendo todas as faturas, categorias, contas e orçamentos.
- **Restauração de Backup:** Carregue um arquivo JSON exportado previamente para restaurar os dados instantaneamente.
- **Cache Local Resiliente:** Operações com sincronização em `localStorage` para resposta imediata na interface.

---

## ⌨️ Atalhos de Teclado Globais

| Tecla | Ação |
| :---: | :--- |
| <kbd>N</kbd> | Abrir modal de **Nova Fatura / Receita** |
| <kbd>D</kbd> | Alternar entre **Modo Claro** e **Modo Escuro** |
| <kbd>P</kbd> | Ativar / Desativar **Modo Privacidade** (ocultar valores) |
| <kbd>1</kbd> | Acessar aba **Visão Geral (Dashboard)** |
| <kbd>2</kbd> | Acessar aba **Lançamentos (Tabela)** |
| <kbd>3</kbd> | Acessar aba **Configurações** |
| <kbd>Ctrl</kbd> + <kbd>S</kbd> | **Salvar alterações** na tela de configurações |

*(Os atalhos são ignorados automaticamente enquanto você estiver digitando em campos de texto ou formulários).*

---

## 🛠️ Tecnologias Utilizadas

### Frontend
- **React 19** com **TypeScript**
- **Vite 6** (Build ultrarrápido, HMR e suporte a PWA)
- **TailwindCSS v4** (Estilização moderna e utilitária)
- **Motion (`motion/react`)** (Transições e animações fluidas)
- **Lucide React** (Ícones vetoriais modernos)
- **Recharts** (Gráficos analíticos e responsivos)

### Backend & API
- **Node.js** com **Express 5**
- **MongoDB** & **Mongoose 9**
- **JSON Web Token (jsonwebtoken)**
- **Bcrypt.js** (Hash seguro de senhas)
- **Nodemailer** (Envio de e-mails transacionais e OTP)
- **Helmet** & **Express Rate Limit** (Segurança e limitação de requisições)

---

## 📁 Arquitetura do Projeto

A aplicação foi estruturada segundo princípios de **modularidade**, **separação de responsabilidades** e **Single Responsibility**:

```
Planilha-de-Financas/
├── api/                             # Handlers de API (autenticação, recuperação de senha e e-mails)
│   ├── _lib/                        # Helpers e serviço de envio de e-mails
│   └── auth/                        # Rotas serverless / endpoints de autenticação
├── scripts/                         # Scripts utilitários (seedMockData.ts para popular dados)
├── src/
│   ├── components/
│   │   ├── dashboard/               # Subcomponentes isolados do Dashboard
│   │   │   ├── CashFlowHero.tsx     # Hero banner de fluxo de caixa e poupança
│   │   │   ├── UpcomingBillsAlert.tsx# Alertas de vencimento e quitação rápida
│   │   │   ├── DashboardKPIs.tsx    # 4 Cards executivos com comparativos
│   │   │   ├── BudgetMonitoringWidget.tsx # Tetos orçamentários por categoria
│   │   │   ├── DashboardCharts.tsx  # Gráficos (Rosca de Categorias & Barras Semestrais)
│   │   │   ├── DashboardTooltip.tsx # Tooltip customizado do Recharts
│   │   │   └── TopExpensesCard.tsx  # Destaque das 5 maiores faturas
│   │   ├── settings/                # Subcomponentes e abas de Configurações
│   │   │   ├── tabs/
│   │   │   │   ├── AparenciaTab.tsx # Aparência, moedas e privacidade
│   │   │   │   ├── CategoriasTab.tsx# Gestão e busca de categorias
│   │   │   │   ├── ContasTab.tsx    # Contas bancárias e chips rápidos
│   │   │   │   ├── OrcamentosTab.tsx# Tetos mensais de despesas
│   │   │   │   ├── SegurancaTab.tsx # Telemetria e timeouts de sessão
│   │   │   │   └── DadosTab.tsx     # Exportação/importação de backup
│   │   │   ├── ColorPickerModal.tsx # Modal com paleta visual não-RGB
│   │   │   ├── IconPickerModal.tsx  # Modal seletor de ícones
│   │   │   └── settingsConstants.ts # Paletas, ícones e opções
│   │   ├── Auth.tsx                 # Login, cadastro e recuperação de senha
│   │   ├── Header.tsx               # Barra de navegação e filtros temporais
│   │   ├── TransactionsTable.tsx    # Tabela rica com filtros, busca e ações em lote
│   │   ├── NewTransactionModal.tsx  # Modal de cadastro de receitas e despesas
│   │   ├── Calculator.tsx           # Widget flutuante de calculadora
│   │   └── InactivityWarningModal.tsx # Modal com contagem regressiva de inatividade
│   ├── hooks/
│   │   ├── useTransactions.ts       # Hook completo de busca, cache e CRUD otimista
│   │   └── useKeyboardShortcuts.ts  # Hook central de atalhos de teclado
│   ├── lib/
│   │   ├── session.ts               # Armazenamento e cálculo de tempo de sessão
│   │   ├── settings.ts              # Preferências, persistência e categorias
│   │   ├── dateUtils.ts             # Projeção de recorrências e parcelas
│   │   ├── utils.ts                 # Formatação de moeda, datas e classes
│   │   └── constants.ts             # Categorias padrão e mapeamentos
│   ├── types.ts                     # Interfaces TypeScript (Transaction, etc.)
│   └── App.tsx                      # Componente raiz enxuto e coordenador de rotas
├── server.ts                        # Servidor Express com APIs e fallback de produção
├── docker-compose.yml               # Orquestração do app + container MongoDB
├── Dockerfile                       # Build multistage para produção
├── package.json
└── README.md
```

---

## 🚀 Como Executar o Projeto

### Pré-requisitos
- [Node.js](https://nodejs.org/) (versão 18 ou superior)
- [MongoDB](https://www.mongodb.com/) (local ou cluster no MongoDB Atlas) ou [Docker](https://www.docker.com/)

---

### Opção 1: Execução Local com Node.js

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/rafaelmm16/Planilha-de-Financas.git
   cd Planilha-de-Financas
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente:**
   Copie o arquivo de exemplo:
   ```bash
   cp .env.example .env
   ```
   Abra o arquivo `.env` e configure sua string de conexão do MongoDB e segredo JWT:
   ```env
   PORT=3000
   JWT_SECRET=sua_chave_secreta_super_segura
   MONGODB_URI=mongodb://localhost:27017/planilha_financas
   ```

4. **(Opcional) Popular o banco com dados demonstrativos:**
   ```bash
   npm run seed:mock
   ```

5. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse a aplicação no seu navegador em: **`http://localhost:3000`**

---

### Opção 2: Execução com Docker & Docker Compose

Se preferir rodar a aplicação junto com um banco MongoDB em containers isolados:

1. **Suba os containers:**
   ```bash
   docker compose up --build -d
   ```

2. **Acesse a aplicação:**
   Acesse: **`http://localhost:3000`**

3. **Para encerrar os containers:**
   ```bash
   docker compose down
   ```

---

## 📧 Configuração do Envio de E-mails (Recuperação de Senha)

A recuperação de senha envia um código de verificação para o e-mail cadastrado. Configure as variáveis no seu `.env`:

### Exemplo: Gmail (Recomendado)
Para usar uma conta do Gmail:
1. Acesse sua [Conta Google > Segurança](https://myaccount.google.com/security).
2. Ative a **Verificação em duas etapas (2FA)**.
3. Acesse **Senhas de aplicativo** (`App Passwords`), crie uma senha com o nome "Planilha de Finanças" e copie os 16 caracteres gerados.
4. Preencha o `.env`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=seu.email@gmail.com
   SMTP_PASS=abcd efgh ijkl mnop
   SMTP_FROM="Planilha de Finanças" <seu.email@gmail.com>
   ```

### Outros Provedores Suportados
- **Outlook / Office 365:** `SMTP_HOST=smtp.office365.com`, porta `587`.
- **Brevo / Sendinblue:** `SMTP_HOST=smtp-relay.brevo.com`, porta `587`.
- **AWS SES / Mailgun:** Preencha os respectivos hosts e credenciais SMTP.

> 💡 **Nota de Desenvolvimento:** Se as variáveis `SMTP_*` ficarem vazias, o sistema automaticamente gera uma conta de teste temporária no Ethereal e exibe o link de visualização do e-mail e o código OTP diretamente no console do servidor.

---

## 📜 Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor com hot-reload e Vite integrado (`server.ts`) |
| `npm run build` | Compila o bundle de produção do frontend e o executável do servidor |
| `npm run start` | Inicia o servidor Node.js com o código compilado da pasta `dist/` |
| `npm run lint` | Executa o TypeScript Compiler (`tsc --noEmit`) para validar tipagem |
| `npm run seed:mock` | Insere dados demonstrativos no banco MongoDB |
| `npm run preview` | Visualiza o build de produção localmente |

---

## 🔒 Boas Práticas de Segurança Implementadas
- Senhas protegidas com salt e hash via **bcrypt**.
- Sessões assinadas com **JSON Web Tokens (JWT)**.
- Proteção contra ataques comuns via cabeçalhos **Helmet** (XSS, Sniffing, Clickjacking).
- Higienização de dados contra **NoSQL Injection** via `express-mongo-sanitize`.
- Limitação de taxa de requisições (**Rate Limiting**) para prevenção de ataques de força bruta.
- Timeout automático de inatividade com aviso visual prévio antes da desconexão.

---

## 📄 Licença
Este projeto é de uso livre para fins educacionais, pessoais e comerciais. Sinta-se à vontade para clonar, customizar e contribuir!
