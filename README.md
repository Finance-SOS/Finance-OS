<div align="center">

  <img src="./public/favicon.svg" width="96" height="96" alt="Finanças Pessoal Logo" />

  # 💰 Finanças Pessoal & Gestão Financeira
  
  **Plataforma Fullstack de Alto Padrão para Gestão Financeira, Análise de Faturas, Compras Futuras e Metas de Economia**

  <p align="center">
    <a href="#-principais-recursos">Recursos</a> •
    <a href="#-arquitetura-do-sistema">Arquitetura</a> •
    <a href="#-como-executar-o-projeto">Como Executar</a> •
    <a href="#-credenciais-da-conta-teste">Conta Teste</a> •
    <a href="#-atalhos-de-teclado-globais">Atalhos</a> •
    <a href="#-referência-da-api-rest">API REST</a> •
    <a href="#-configuração-de-e-mail-resend--smtp">E-mails</a>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/Versão-2.5.0--Titanium-6366f1?style=for-the-badge&logo=rocket" alt="Versão 2.5.0 Titanium" />
    <img src="https://img.shields.io/badge/React-19.3-61dafb?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7.0-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-8.3-646cff?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/TailwindCSS-v4-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="TailwindCSS v4" />
    <img src="https://img.shields.io/badge/Express-5.3-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-47a248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Licença-MIT-10b981?style=for-the-badge" alt="Licença MIT" />
  </p>

</div>

---

## 📖 Visão Geral

O **Finanças Pessoal** é uma solução web fullstack profissional concebida para transformar a forma como você gerencia seu patrimônio, fluxo de caixa, planejamento de aquisições e metas de economia.

Projetada com rigor estético, alta fidelidade visual e tecnologias de ponta (**React 19**, **Tailwind CSS v4**, **Express 5** e **MongoDB**), a plataforma une um dashboard analítico executivo a um controle granular de lançamentos, simulador de compras futuras, tabelas interativas de desafios de economia, segurança corporativa de sessão e suporte a múltiplos temas e moedas.

> [!TIP]
> **Destaque em Performance e UX:** A interface conta com projeções virtuais automáticas para faturas recorrentes, modo de privacidade instantâneo (<kbd>P</kbd>), atalhos de teclado globais, compressão client-side de comprovantes anexados e sincronização híbrida com resiliência local.

---

## ✨ Principais Recursos

### 📊 1. Painel Executivo (Dashboard & BI)
- **Fluxo de Caixa Consolidado (Hero Banner):** Acompanhamento em tempo real de Receitas Totais, Faturas do Mês, Saldo Líquido (Superávit/Déficit) e Taxa de Poupança com barra de progresso animada.
- **KPIs Executivos Inteligentes:**
  - **Total em Faturas:** Comparativo percentual dinâmico frente à média histórica dos últimos 3 meses.
  - **Faturas Pendentes vs. Liquidadas:** Indicadores de volume e percentual de quitação mensal.
  - **Média Trimestral:** Cálculo do consumo médio com desvio financeiro e tendência.
  - **Drill-down Interativo:** Clique em qualquer card de KPI para filtrar a tabela de lançamentos com 1 clique.
- **Gráficos Interativos (Recharts):**
  - **Rosca por Categoria:** Distribuição percentual com totalizadores centrais dinâmicos, chips clicáveis e legendas inteligentes.
  - **Evolução Semestral:** Gráfico de barras duplas comparando Receitas vs. Faturas dos últimos 6 meses.
- **Alertas de Vencimento Antecipado:** Painel com destaque para contas atrasadas, que vencem hoje ou nos próximos dias (antecedência configurável em *Configurações* entre 3, 5, 7 ou 10 dias), com ajuste rápido do dia de vencimento e quitação com 1 clique.
- **Tetos e Orçamentos (Budgets):** Monitoramento de limites mensais por categoria com avisos visuais de margem esgotada.
- **Top 5 Maiores Despesas:** Destaque dos maiores compromissos financeiros do mês para controle de corte de gastos.

---

### 💳 2. Gestão de Lançamentos & Faturas
- **Controle Flexível de Transações:** Cadastro de despesas e receitas à vista, fixas mensais ou parceladas (ex: `1/12`).
- **Projeções Virtuais Automáticas:** Lançamentos fixos e parcelas futuras são projetados automaticamente nos meses seguintes sem duplicar registros no banco até que sejam editados ou quitados.
- **Anexo de Comprovantes com Compressão:** Upload de recibos e notas fiscais com compressão client-side inteligente em JPEG e suporte à captura direta por câmera.
- **Organização em Pastas & Grupos (Folders):**
  - **Agrupamento em Massa:** Selecione 2 ou mais faturas e junte-as em uma pasta personalizada (ex: *Viagem Salvador*, *Reforma Escritório*, *IPVA 2026*, *Casamento*).
  - **Modal Inteligente de Pastas:** Crie novas pastas na hora ou selecione pastas já existentes através de chips interativos.
  - **Badges Interativos:** Faturas agrupadas exibem uma etiqueta de pasta na tabela com filtro instantâneo por clique.
  - **Filtro Rápido por Pasta:** Dropdown exclusivo na barra de busca para isolar e analisar os gastos de uma pasta específica.
  - **Desvinculação em Lote:** Opção de remover as faturas de suas pastas em massa com um único clique.
- **Ações em Massa (Bulk Actions):** Seleção múltipla para agrupamento em pastas, exclusão em lote ou alteração simultânea de status (Marcar como Paga/Pendente).
- **Filtros e Pesquisas Avançadas:**
  - Busca textual em tempo real por descrição, anotação ou nome da pasta.
  - Filtro por período predefinido (Mês/Ano, Últimos 7 dias, Últimos 30 dias) ou intervalo de datas customizado.
  - Filtro por tipo (Receitas/Despesas), status (Todas, Pagas, Pendentes), categoria e pasta/grupo.
- **Duplicação Ágil:** Clone qualquer transação existente com um único clique para acelerar cadastros repetitivos.
- **Exportação & Relatórios:** Exporte seus lançamentos para **CSV**, **JSON** estruturado ou gere uma visualização otimizada para **impressão/PDF**.

---

### 🛍️ 3. Compras Futuras & Simulador de Impacto
- **Planejamento de Aquisições:** Cadastre desejos e compras futuras com valor, parcelamento, data prevista, categoria, forma de pagamento, prioridade (*Alta*, *Média*, *Baixa*), link da loja e observações.
- **Simulador de Fluxo de Caixa (6 ou 12 meses):** Gráfico empilhado comparando despesas já comprometidas (fixas + parcelas ativas) com o acréscimo mensal das compras simuladas.
- **Diagnóstico "Cabe no Bolso?":** Calcula automaticamente o saldo livre médio, pico mensal simulado e alerta quando algum mês fica apertado (>85% comprometido) ou negativo.
- **Ações Rápidas:** Ative/desative itens da simulação em 1 clique, adie em +1 mês ou converta uma compra planejada diretamente em fatura real na aba de lançamentos.

---

### 🐷 4. Metas de Economia (Tabelas Interativas de Depósitos)
- **Pré-Tabelas Prontas (1 Clique):**
  - **Meta R$ 1.000 Rápida** (25 blocos de R$ 10 a R$ 85)
  - **Desafio das 52 Semanas** (52 blocos de R$ 1 a R$ 52 — total R$ 1.378)
  - **Reserva de R$ 5.000** (50 blocos de R$ 20 a R$ 200)
  - **Desafio dos 100 Envelopes** (100 blocos de R$ 1 a R$ 100 — total R$ 5.050)
  - **Meta R$ 10.000** (100 blocos de R$ 20 a R$ 200)
  - **Desafio dos 200 Depósitos** (200 blocos de R$ 1 a R$ 200 — total R$ 20.100)
- **Criador de Tabelas Personalizadas:** Monte sua própria tabela escolhendo cor, nome, quantidade de blocos (2 a 365) e formato (*Dividir Meta*, *Valor Fixo* ou *Progressivo*) com pré-visualização instantânea.
- **Blocos Clicáveis com Persistência no Banco:** Clique em qualquer bloco para marcar que aquela quantia foi guardada (com registro automático da data de depósito), salvo diretamente na coleção `savingsgoals` do MongoDB.
- **Ferramentas de Progresso:** Cards de KPIs (total guardado, quanto falta, blocos concluídos e progresso %), filtros (*Todos*, *Faltam*, *Guardados*), ordenação (*Ordem*, *Menor*, *Maior*) e botão **Sortear Próximo** para escolher aleatoriamente o próximo depósito.

---

### 👤 5. Perfil do Usuário & Personalização
- **Foto de Perfil & Upload:** Suporte a fotos customizadas com recorte quadrado e compressão automática.
- **Galeria de Avatares Vetoriais:** 6 opções de avatares modernos em SVG de alta definição (*Executivo Tech*, *Finanças & Invest*, *Criativo & Design*, *VIP Gold*, *Tech Neón* e *Noite Profunda*).
- **Dados Cadastrais:** Gestão de nome, telefone, biografia e ocupação profissional com persistência no banco de dados.

---

### 🎨 6. Experiência Visual & Usabilidade
- **5 Esquemas de Acento Visual:**
  - 🟣 **Índigo Real** (Padrão corporativo refinado)
  - 🟢 **Esmeralda** (Foco em finanças e crescimento)
  - 🔵 **Ciano Neón** (Moderno e tecnológico)
  - 🔴 **Rosa Elétrico** (Vibrante e expressivo)
  - 🟡 **Âmbar Dourado** (Elegante e caloroso)
- **Modo Escuro & Modo Claro:** Transição fluida com retenção das preferências do usuário no banco e no navegador.
- **Modo Privacidade (<kbd>P</kbd>):** Oculte instantaneamente todos os valores monetários da tela (`R$ •••••`), perfeito para locais públicos ou reuniões.
- **Paleta Refinada com 24 Cores e 24 Ícones Temáticos:** Para personalizar categorias e contas com cores individuais.
- **Multimoeda:** Formatação em **Real (`BRL - R$`)**, **Dólar (`USD - $`)**, **Euro (`EUR - €`)** e **Libra (`GBP - £`)**.
- **Calculadora Integrada:** Widget flutuante arrastável com histórico de cálculos e suporte a teclado disponível em qualquer tela.
- **Bloco de Notas & Lembretes Financeiros (<kbd>O</kbd>):** Painel flutuante com notas no estilo post-it, 6 esquemas de cores, fixação no topo, busca em tempo real, cópia rápida e sincronização automática com o banco de dados.

---

### 🛡️ 7. Segurança, Sessão & Confiabilidade
- **Criptografia Forte:** Senhas protegidas com salt e hash via **bcryptjs**.
- **Autenticação Segura via JWT:** Tokens assinados com expiração e verificação ativa em todas as rotas da API.
- **Proteção de Headers:** Implementação completa de **Helmet** com políticas contra XSS, clickjacking e MIME sniffing.
- **Proteção contra NoSQL Injection:** Higienização de entradas via **express-mongo-sanitize**.
- **Rate Limiting:** Limitação dinâmica de requisições gerais e de autenticação para coibir ataques de força bruta.
- **Telemetria de Inatividade com Aviso Visual:**
  - Monitoramento contínuo de tempo ativo e contagem regressiva em tempo real.
  - Alerta modal configurável antes do encerramento automático da sessão.
- **Recuperação de Senha Segura via OTP:**
  - Código numérico criptograficamente seguro de 6 dígitos (`crypto.randomInt`) formatado em e-mail HTML responsivo.
  - Suporte nativo à **API do Resend** e múltiplos provedores SMTP (Gmail, Outlook, Brevo, AWS SES) com fallback de simulação via **Ethereal**.

---

### 💾 8. Dados, Armazenamento & Backup
- **Armazenamento Híbrido:** Integração nativa com **MongoDB** combinada a cache inteligente em **localStorage** isolado por usuário.
- **Exportação Completa de Dados:** Download de arquivo JSON único com todas as faturas, categorias personalizadas, contas bancárias, tetos orçamentários, preferências, notas, compras futuras e metas de economia.
- **Restauração de Backup:** Importação instantânea de arquivos de backup JSON com sincronização automática para o banco de dados.

---

## 🏗️ Arquitetura do Sistema

```mermaid
flowchart TB
    subgraph Frontend["🌐 Frontend (Client-Side)"]
        UI["React 19 + TypeScript\nVite + TailwindCSS v4"]
        Motion["Motion (Animações)"]
        Recharts["Recharts (BI & Gráficos)"]
        LocalStorage[("Cache LocalStorage\n& Sessão Híbrida")]
        UI <--> LocalStorage
        UI --> Motion
        UI --> Recharts
    end

    subgraph Backend["⚙️ Backend & API"]
        Server["Express 5 / Node.js (server.ts)\n& Vercel Serverless (api/)"]
        Middlewares["Middlewares de Segurança\nHelmet • CORS • Rate Limit • Mongo Sanitize"]
        AuthMiddleware["JWT Authentication\n& Verificação de Sessão"]
        EmailService["Email Service\n(Resend API / SMTP / Ethereal)"]
        
        Server --> Middlewares
        Middlewares --> AuthMiddleware
        Server --> EmailService
    end

    subgraph Database["🗄️ Persistência de Dados"]
        Mongo[("MongoDB / Atlas\n(Mongoose 9)")]
    end

    UI -- "REST API (JSON & JWT Bearer)" --> Server
    Server <--> Mongo
```

---

## 📁 Estrutura de Diretórios

```
Planilha-de-Financas/
├── api/                                # Funções serverless (Vercel) e módulos de API
│   ├── _lib/                           # Utilitários internos (auth, DB, e-mails, seeds)
│   │   ├── auth.ts                     # Middleware e verificação JWT
│   │   ├── categories.ts               # Model Mongoose de categorias
│   │   ├── emailService.ts             # Envio de e-mails OTP (Resend / SMTP / Ethereal)
│   │   ├── initialUserData.ts          # Categorias, contas e metas padrão para novos usuários
│   │   └── transactions.ts             # Conexão MongoDB e model de transações
│   ├── auth/
│   │   └── [action].ts                 # Endpoints /login, /register, /verify, /profile, /forgot-password, /reset-password
│   ├── accounts.ts                     # CRUD e sync de contas bancárias
│   ├── budgets.ts                      # CRUD e sync de metas orçamentárias
│   ├── categories.ts                   # CRUD e sync de categorias personalizadas
│   ├── future-purchases.ts             # CRUD de compras futuras e simulações
│   ├── notes.ts                        # CRUD do bloco de notas financeiras
│   ├── preferences.ts                  # CRUD de preferências visuais e sessão
│   ├── savings-goals.ts                # CRUD de metas de economia (tabelas de blocos)
│   └── transactions.ts                 # CRUD de transações e faturas
├── public/                             # Ativos públicos estáticos
│   ├── favicon.svg                     # Logotipo vetorial de alta definição
│   ├── favicon.png                     # Ícone de fallback
│   └── sw.js                           # Limpeza de Service Worker
├── scripts/                            # Scripts utilitários de manutenção e testes
│   ├── createTestUser.ts               # Criação do usuário de testes oficial
│   ├── exportAllToDB.ts                # Exportação completa de dados para o banco
│   ├── exportCategoriesToDB.ts         # Migração de categorias padrão
│   └── seedMockData.ts                 # População rápida de dados demonstrativos
├── src/                                # Código-fonte principal do frontend
│   ├── components/                     # Componentes de interface React
│   │   ├── dashboard/                  # Widgets modulares do Dashboard
│   │   │   ├── CashFlowHero.tsx        # Hero banner de fluxo de caixa e poupança
│   │   │   ├── DashboardKPIs.tsx       # Cards executivos com comparativo histórico
│   │   │   ├── DashboardCharts.tsx     # Gráficos Recharts (Rosca e Barras)
│   │   │   ├── UpcomingBillsAlert.tsx  # Alertas de vencimento iminente
│   │   │   ├── BudgetMonitoringWidget.tsx # Tetos orçamentários por categoria
│   │   │   ├── TopExpensesCard.tsx     # Destaque das 5 maiores despesas
│   │   │   └── DashboardTooltip.tsx    # Tooltip customizado dos gráficos
│   │   ├── settings/                   # Subtelas de Configurações
│   │   │   ├── tabs/                   # Abas: Perfil, Aparência, Categorias, Contas, Orçamentos, Segurança, Dados
│   │   │   ├── ColorPickerModal.tsx    # Modal com paleta visual de cores
│   │   │   ├── IconPickerModal.tsx     # Modal seletor de ícones
│   │   │   └── settingsConstants.ts    # Constantes e paletas das configurações
│   │   ├── ui/
│   │   │   └── CustomSelect.tsx        # Componente de seleção customizado com portal
│   │   ├── Auth.tsx                    # Login, cadastro e recuperação de senha
│   │   ├── Calculator.tsx              # Widget flutuante de calculadora
│   │   ├── Dashboard.tsx               # Painel geral (Visão Geral)
│   │   ├── FuturePurchases.tsx         # Planejador e simulador de compras futuras
│   │   ├── Header.tsx                  # Barra de navegação, filtros e barra mobile
│   │   ├── InactivityWarningModal.tsx  # Modal de contagem regressiva de inatividade
│   │   ├── NewTransactionModal.tsx     # Modal de cadastro de receitas e despesas
│   │   ├── NotesWidget.tsx             # Bloco de notas financeiras flutuante
│   │   ├── SavingsGoals.tsx            # Metas de economia com tabelas clicáveis
│   │   ├── Settings.tsx                # Central de configurações
│   │   ├── ThemeSwitch.tsx             # Alternador animado de tema claro/escuro
│   │   └── TransactionsTable.tsx       # Tabela com busca, ordenação e ações em massa
│   ├── hooks/                          # Custom hooks reutilizáveis
│   │   ├── useTransactions.ts          # Gerenciamento de estado, cache e sincronização
│   │   └── useKeyboardShortcuts.ts     # Atalhos globais do teclado
│   ├── lib/                            # Helpers, clientes de API e utilitários
│   │   ├── constants.ts                # Cores, etiquetas, palavras-chave e metadados
│   │   ├── dateUtils.ts                # Projeção de recorrências, parcelas e datas
│   │   ├── futurePurchases.ts          # Cliente API e motor de previsão mensal
│   │   ├── imageUtils.ts               # Compressão client-side de imagens e avatares
│   │   ├── notes.ts                    # Cliente API e cache das notas
│   │   ├── savingsGoals.ts             # Pré-tabelas, gerador e cliente API de metas
│   │   ├── session.ts                  # Telemetria e gestão de timeouts de sessão
│   │   ├── settings.ts                 # Configurações, sincronização e backup JSON
│   │   ├── useSessionManager.ts        # Hook de monitoramento de inatividade
│   │   └── utils.ts                    # Formatação de datas e moedas
│   ├── types.ts                        # Interfaces e definições de tipos TypeScript
│   └── App.tsx                         # Componente raiz e orquestrador de estado
├── server.ts                           # Servidor unificado Express + Vite
├── vercel.json                         # Regras de rewrites para deploy na Vercel
├── vite.config.ts                      # Configuração Vite, Tailwind v4 e PWA
└── package.json                        # Dependências e scripts npm
```

---

## 🚀 Como Executar o Projeto

### Pré-requisitos
- [Node.js](https://nodejs.org/) (versão 18 ou superior)
- [MongoDB](https://www.mongodb.com/) (Instância local ou cluster na nuvem [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))

---

### Execução Local com Node.js

1. **Clone o repositório e acesse a pasta:**
   ```bash
   git clone https://github.com/rafaelmm16/Planilha-de-Financas.git
   cd Planilha-de-Financas
   ```

2. **Instale as dependências do projeto:**
   ```bash
   npm install
   ```

3. **Configure as Variáveis de Ambiente:**
   Crie o arquivo `.env` a partir do modelo de exemplo:
   ```bash
   cp .env.example .env
   ```
   Abra o `.env` e configure sua chave JWT e string de conexão do MongoDB:
   ```env
   PORT=3000
   JWT_SECRET=coloque_uma_chave_secreta_super_segura_aqui
   MONGODB_URI=mongodb://localhost:27017/planilha_financas
   ```

4. **Gere os dados do usuário de teste (Opcional):**
   ```bash
   npm run user:test
   ```

5. **Inicie o servidor de desenvolvimento com Hot-Reload:**
   ```bash
   npm run dev
   ```
   Acesse a aplicação no endereço: **`http://localhost:3000`**

---

## 👤 Credenciais da Conta Teste

Para explorar a plataforma imediatamente com dados ricos e lançamentos pré-populados, utilize o script de criação:

```bash
npm run user:test
```

| Campo | Valor Padrão |
| :--- | :--- |
| **E-mail** | `teste@teste.com` |
| **Senha** | `teste123` |
| **Conteúdo Inicial** | Categorias personalizadas, contas, tetos orçamentários e transações simuladas |

*(Você também pode criar usuários customizados informando argumentos: `npx tsx scripts/createTestUser.ts --email=seu@email.com --password=suasenha`)*

---

## ⌨️ Atalhos de Teclado Globais

Acelere sua navegação pelo sistema com atalhos inteligentes:

| Tecla | Ação |
| :---: | :--- |
| <kbd>N</kbd> | Abrir modal para cadastrar **Nova Fatura / Receita** |
| <kbd>O</kbd> | Abrir / Fechar **Bloco de Notas & Lembretes Financeiros** |
| <kbd>D</kbd> | Alternar entre **Modo Claro** e **Modo Escuro** |
| <kbd>P</kbd> | Ativar / Desativar **Modo Privacidade** (ocultar valores em tela) |
| <kbd>1</kbd> | Ir para a aba **Visão Geral (Dashboard)** |
| <kbd>2</kbd> | Ir para a aba **Faturas & Lançamentos** |
| <kbd>3</kbd> | Ir para a aba **Compras Futuras** |
| <kbd>4</kbd> | Ir para a aba **Metas de Economia** |
| <kbd>5</kbd> | Ir para a aba **Configurações** |
| <kbd>Esc</kbd> | Fechar qualquer modal ativo |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | Salvar / Confirmar formulário no modal de lançamento |
| <kbd>Ctrl</kbd> + <kbd>S</kbd> | Salvar preferências na tela de configurações |

> ℹ️ *Os atalhos globais de navegação são suspensos automaticamente enquanto você estiver digitando em campos de texto ou usando teclas modificadoras (`Ctrl`, `Cmd`, `Alt`).*

---

## 📡 Referência da API REST

A API do servidor Express (e das funções serverless em `api/`) expõe rotas seguras e padronizadas:

### Autenticação & Perfil (`/api/auth`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | ❌ | Cadastra um novo usuário com dados iniciais |
| `POST` | `/api/auth/login` | ❌ | Autentica o usuário e retorna o token JWT |
| `GET` | `/api/auth/verify` | ✅ | Valida a autenticidade e expiração do token |
| `PUT` / `PATCH` | `/api/auth/profile` | ✅ | Atualiza dados cadastrais, cargo, bio e avatar |
| `POST` | `/api/auth/forgot-password` | ❌ | Gera e envia código OTP de recuperação por e-mail |
| `POST` | `/api/auth/reset-password` | ❌ | Valida o código OTP e redefine a senha do usuário |

### Transações & Lançamentos (`/api/transactions`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/transactions` | ✅ | Lista todas as transações do usuário autenticado |
| `POST` | `/api/transactions` | ✅ | Cria uma nova transação (à vista, fixa ou parcelada) |
| `PUT` | `/api/transactions/:id` | ✅ | Atualiza dados de uma transação específica |
| `DELETE` | `/api/transactions/:id` | ✅ | Remove uma transação (e sua série recorrente associada) |

### Compras Futuras (`/api/future-purchases`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/future-purchases` | ✅ | Lista todas as compras futuras planejadas |
| `POST` | `/api/future-purchases` | ✅ | Cria uma nova compra planejada para simulação |
| `PUT` | `/api/future-purchases/:id` | ✅ | Atualiza valor, data, prioridade, status ou simulação |
| `DELETE` | `/api/future-purchases/:id` | ✅ | Remove uma compra planejada |

### Metas de Economia (`/api/savings-goals`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/savings-goals` | ✅ | Lista todas as tabelas de metas de economia do usuário |
| `POST` | `/api/savings-goals` | ✅ | Cria uma nova tabela (pré-tabela pronta ou personalizada) |
| `PUT` | `/api/savings-goals/:id` | ✅ | Atualiza metadados ou marca/desmarca blocos depositados |
| `DELETE` | `/api/savings-goals/:id` | ✅ | Exclui uma tabela de meta de economia |

### Bloco de Notas & Lembretes (`/api/notes`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/notes` | ✅ | Lista todas as anotações do usuário (ordenadas por fixadas e recentes) |
| `POST` | `/api/notes` | ✅ | Cria uma nova anotação financeira |
| `PUT` | `/api/notes/:id` | ✅ | Atualiza título, conteúdo, cor ou status de fixada |
| `DELETE` | `/api/notes/:id` | ✅ | Remove uma anotação |

### Configurações & Parâmetros (`/api/*`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` / `POST` | `/api/categories` e `/api/categories/sync` | ✅ | Consulta e sincronização das categorias do usuário |
| `GET` / `POST` | `/api/accounts` e `/api/accounts/sync` | ✅ | Gestão e sincronização das contas e formas de pagamento |
| `GET` / `POST` | `/api/budgets` e `/api/budgets/sync` | ✅ | Consulta e sincronização dos tetos orçamentários |
| `GET` / `PUT` / `POST` | `/api/preferences` | ✅ | Sincronização de preferências visuais, moeda e sessão |

---

## 📧 Configuração de E-mail (Resend & SMTP)

O serviço de recuperação de senha envia um e-mail com design moderno e código OTP de uso único.

### Opção 1: Resend API (Recomendado)
```env
RESEND_API_KEY=re_sua_chave_api_do_resend_aqui
RESEND_FROM="Finanças Pro <onboarding@resend.dev>"
```

### Opção 2: Servidor SMTP Tradicional
```env
# Exemplo com Gmail (Requer Senha de Aplicativo 2FA)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu.email@gmail.com
SMTP_PASS=sua_senha_de_aplicativo_de_16_digitos
SMTP_FROM="Finanças Pessoal" <seu.email@gmail.com>
```

### Outros Provedores SMTP Compatíveis:
- **Outlook / Office 365:** `SMTP_HOST=smtp.office365.com` (Porta `587`)
- **Brevo (Sendinblue):** `SMTP_HOST=smtp-relay.brevo.com` (Porta `587`)
- **AWS SES / Mailgun:** Preencha seus hosts e credenciais SMTP correspondentes.

> 🧪 **Simulação de Testes (Fallback Automático):** Caso nenhuma variável `RESEND_API_KEY` ou `SMTP_*` seja configurada, o sistema gera automaticamente uma conta de testes efêmera no **Ethereal Mail** e exibe o link de visualização do e-mail simulado e o código OTP no console do servidor.

---

## 📜 Scripts do Projeto

Todos os comandos essenciais para desenvolvimento, build e manutenção:

```bash
# Desenvolvimento com Hot-Reload (Vite + Express)
npm run dev

# Validação estática de tipos TypeScript
npm run lint

# Criação de bundle de produção otimizado (Frontend + Backend)
npm run build

# Execução do bundle compilado (Produção)
npm run start

# Criação do usuário de teste com dados simulados
npm run user:test

# População direta de dados de teste (Mock)
npm run seed:mock

# Migração das categorias padrão para o banco
npm run db:export-categories

# Exportação integral de dados para o MongoDB
npm run db:export-all

# Limpeza de artefatos de build
npm run clean
```

---

## 🔒 Boas Práticas de Segurança em Destaque

- **Proteção de Credenciais:** Hashes gerados com salt criptográfico de alta complexidade (`bcryptjs`).
- **Isolamento por Usuário:** Todas as consultas no banco de dados aplicam o identificador exclusivo `userId` extraído diretamente do token JWT verificado.
- **Higienização de Entradas:** Sanitização contra operadores maliciosos de injeção MongoDB (`$gt`, `$ne`, etc.) e validação de ObjectIds.
- **Códigos OTP Seguros:** Geração de códigos de recuperação utilizando `crypto.randomInt`.
- **Tolerância a Falhas e Modo Offline:** Em caso de perda momentânea de conexão com o banco, o cliente mantém a operabilidade via cache local isolado por usuário.

---

## 📄 Licença

Este projeto é distribuído sob a licença **MIT**. Você é livre para utilizar, modificar e distribuir este software para fins pessoais, educacionais ou comerciais.

<div align="center">
  <sub>Construído com excelência visual, React 19, TypeScript e Express 5. Desenvolvido para simplificar sua vida financeira.</sub>
</div>
