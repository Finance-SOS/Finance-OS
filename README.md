<div align="center">

  <img src="./public/favicon.svg" width="96" height="96" alt="Finanças Pessoal Logo" />

  # 💰 Finanças Pessoal & Gestão Financeira
  
  **Plataforma Fullstack de Alto Padrão para Gestão Financeira, Análise de Faturas e Planejamento Orçamentário**

  <p align="center">
    <a href="#-principais-recursos">Recursos</a> •
    <a href="#-arquitetura-do-sistema">Arquitetura</a> •
    <a href="#-como-executar">Como Executar</a> •
    <a href="#-credenciais-de-teste">Conta Teste</a> •
    <a href="#-atalhos-de-teclado">Atalhos</a> •
    <a href="#-referência-da-api">API REST</a> •
    <a href="#-envio-de-e-mails">E-mails & SMTP</a>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/Versão-2.5.0--Titanium-6366f1?style=for-the-badge&logo=rocket" alt="Versão 2.5.0 Titanium" />
    <img src="https://img.shields.io/badge/React-19.3-61dafb?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7.0-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-8.3-646cff?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/TailwindCSS-v4-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="TailwindCSS v4" />
    <img src="https://img.shields.io/badge/Express-5.3-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-47a248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Docker-Ready-2496ed?style=for-the-badge&logo=docker&logoColor=white" alt="Docker Ready" />
    <img src="https://img.shields.io/badge/Licença-MIT-10b981?style=for-the-badge" alt="Licença MIT" />
  </p>

</div>

---

## 📖 Visão Geral

O **Finanças Pessoal** é uma solução web fullstack profissional concebida para transformar a forma como você gerencia seu patrimônio, fluxo de caixa e compromissos financeiros. 

Projetada com rigor estético, alta fidelidade visual e tecnologias de ponta (**React 19**, **Tailwind CSS v4**, **Express 5** e **MongoDB**), a plataforma une um dashboard analítico executivo a um controle granular de lançamentos, parcelamentos inteligentes, segurança corporativa de sessão e suporte a múltiplos temas e moedas.

> [!TIP]
> **Destaque em Performance e UX:** A interface conta com projeções virtuais automáticas para faturas recorrentes, modo de privacidade instantâneo (<kbd>P</kbd>), atalhos de teclado globais, compressão client-side de comprovantes anexados e sincronização híbrida com resiliência local.

---

## ✨ Principais Recursos

### 📊 1. Painel Executivo (Dashboard & BI)
- **Fluxo de Caixa Consolidado (Hero Banner):** Acompanhamento em tempo real de Receitas Totais, Faturas do Mês, Saldo Líquido (Superávit/Déficit) e Taxa de Poupança com barra de progresso colorida.
- **KPIs Executivos Inteligentes:**
  - **Total em Faturas:** Comparativo percentual dinâmico frente à média histórica dos últimos 3 meses.
  - **Faturas Pendentes vs. Liquidadas:** Indicadores de volume e percentual de quitação mensal.
  - **Média Trimestral:** Cálculo do consumo médio com desvio financeiro e tendência.
  - **Drill-down Interativo:** Clique em qualquer card de KPI para filtrar a tabela de lançamentos com 1 clique.
- **Gráficos Interativos (Recharts):**
  - **Rosca por Categoria:** Distribuição percentual com totalizadores centrais dinâmicos, chips clicáveis e legendas inteligentes.
  - **Evolução Semestral:** Gráfico de barras duplas comparando Receitas vs. Faturas dos últimos 6 meses.
- **Alertas de Vencimento Antecipado:** Painel com destaque para contas atrasadas, que vencem hoje ou nos próximos 5 dias, com botão de quitação rápida com 1 clique.
- **Tetos e Orçamentos (Budgets):** Monitoramento de limites mensais por categoria com avisos visuais de margem esgotada.
- **Top 5 Maiores Despesas:** Destaque dos maiores compromissos financeiros do mês para controle de corte de gastos.

---

### 💳 2. Gestão de Lançamentos & Faturas
- **Controle Flexível de Transações:** Cadastro de despesas e receitas à vista, fixas mensais ou parceladas (ex: `1/12`).
- **Projeções Virtuais Automáticas:** Lançamentos fixos e parcelas futuras são projetados automaticamente nos meses seguintes sem duplicar registros no banco até que sejam editados ou quitados.
- **Anexo de Comprovantes com Compressão:** Upload de recibos e notas fiscais com compressão client-side inteligente em WebP/JPEG e suporte à captura direta por câmera.
- **Organização em Pastas & Grupos (Folders):**
  - **Agrupamento em Massa:** Selecione 2 ou mais faturas e junte-as em uma pasta personalizada (ex: *Viagem Salvador*, *Reforma Escritório*, *IPVA 2026*, *Casamento*).
  - **Modal Inteligente de Pastas:** Crie novas pastas na hora ou selecione pastas já existentes através de chips interativos.
  - **Badges Interativos:** Faturas agrupadas exibem uma etiqueta de pasta na tabela com filtro instantâneo por clique.
  - **Filtro Rápido por Pasta:** Dropdown exclusivo na barra de busca para isolar e analisar os gastos de uma pasta específica.
  - **Desvinculação em Lote:** Opção de remover as faturas de suas pastas em massa com um único clique.
- **Ações em Massa (Bulk Actions):** Seleção múltipla para agrupamento em pastas, exclusão em lote ou alteração simultânea de status (Marcar como Paga/Pendente).
- **Filtros e Pesquisas Avançadas:**
  - Busca textual em tempo real por descrição ou nome da pasta.
  - Filtro por período predefinido (Mês/Ano) ou intervalo de datas customizado.
  - Filtro por status (Todas, Pagas, Pendentes), por categoria e por pasta/grupo.
- **Duplicação Ágil:** Clone qualquer transação existente com um único clique para acelerar cadastros repetitivos.
- **Exportação & Relatórios:** Exporte seus lançamentos para **CSV**, **JSON** estruturado ou gere uma visualização otimizada para **impressão/PDF**.

---

### 👤 3. Perfil do Usuário & Personalização
- **Foto de Perfil & Upload:** Suporte a fotos customizadas com redimensionamento e compressão automática.
- **Galeria de Avatares Vetoriais:** 6 opções de avatares modernos em SVG de alta definição (*Executivo Tech*, *Finanças & Invest*, *Criativo & Design*, *VIP Gold*, *Tech Neón* e *Noite Profunda*).
- **Dados Cadastrais:** Gestão de nome, telefone, biografia e ocupação profissional com persistência no banco de dados.

---

### 🎨 4. Experiência Visual & Usabilidade
- **5 Esquemas de Acento Visual:**
  - 🟣 **Índigo Real** (Padrão corporativo refinado)
  - 🟢 **Esmeralda** (Foco em finanças e crescimento)
  - 🔵 **Ciano Neón** (Moderno e tecnológico)
  - 🔴 **Rosa Elétrico** (Vibrante e expressivo)
  - 🟡 **Âmbar Dourado** (Elegante e caloroso)
- **Modo Escuro & Modo Claro:** Transição fluida com retenção das preferências do usuário no banco e no navegador.
- **Modo Privacidade (<kbd>P</kbd>):** Oculte instantaneamente todos os valores monetários da tela (`R$ •••••••`), perfeito para locais públicos ou reuniões.
- **Paleta Refinada com 24 Cores:** Classificadas por grupos cromáticos para estilizar categorias personalizadas.
- **24 Ícones Temáticos:** Ícones do Lucide para categorização (Alimentação, Moradia, Transporte, Pets, Saúde, etc.).
- **Multimoeda:** Formatação em **Real (`BRL - R$`)**, **Dólar (`USD - $`)**, **Euro (`EUR - €`)** e **Libra (`GBP - £`)**.
- **Calculadora Integrada:** Widget flutuante com histórico de cálculos disponível em qualquer tela.
- **Bloco de Notas & Lembretes Financeiros (<kbd>O</kbd>):** Widget e painel flutuante com notas no estilo post-it, 6 esquemas de cores, fixação no topo, busca em tempo real, cópia rápida e sincronização automática com o banco de dados.

---

### 🛡️ 5. Segurança, Sessão & Confiabilidade
- **Criptografia Forte:** Senhas protegidas com salt e hash via **bcryptjs**.
- **Autenticação Segura via JWT:** Tokens assinados com expiração e verificação ativa em todas as rotas da API.
- **Proteção de Headers:** Implementação completa de **Helmet** com políticas contra XSS, clickjacking e MIME sniffing.
- **Proteção contra NoSQL Injection:** Higienização de entradas via **express-mongo-sanitize**.
- **Rate Limiting:** Limitação dinâmica de requisições gerais e de autenticação para coibir ataques de força bruta.
- **Telemetria de Inatividade com Aviso Visual:**
  - Monitoramento contínuo de tempo ativo.
  - Alerta modal com contagem regressiva configurável antes do encerramento da sessão.
- **Recuperação de Senha Segura via OTP:**
  - Envio de código numérico de 6 dígitos formatado em e-mail HTML responsivo.
  - Suporte a múltiplos provedores SMTP (Gmail, Outlook, Brevo, AWS SES) com fallback de simulação via **Ethereal**.

---

### 💾 6. Dados, Armazenamento & Backup
- **Armazenamento Híbrido:** Integração nativa com **MongoDB** combinada a cache inteligente em **localStorage** para experiência instantânea sem travamentos.
- **Exportação Completa de Dados:** Download de arquivo JSON único com todas as faturas, categorias personalizadas, contas bancárias e tetos orçamentários.
- **Restauração de Backup:** Importação instantânea de arquivos de backup com validação de esquema.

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
        Server["Express 5 / Node.js\n(server.ts)"]
        Middlewares["Middlewares de Segurança\nHelmet • CORS • Rate Limit • Mongo Sanitize"]
        AuthMiddleware["JWT Authentication\n& Verificação de Sessão"]
        EmailService["Nodemailer Service\n(Gmail / Outlook / Brevo / Ethereal)"]
        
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
├── api/                             # Endpoints e serviços de backend modulares
│   ├── _lib/                        # Utilitários internos (e-mails, auth, seeds)
│   │   ├── auth.ts                  # Middleware de autorização JWT
│   │   ├── emailService.ts          # Envio de e-mails transacionais e OTP
│   │   └── initialUserData.ts       # Categorias e dados padrão para novos usuários
│   ├── auth/                        # Endpoints de autenticação (/login, /register, /profile, etc.)
│   ├── accounts.ts                  # CRUD de contas bancárias
│   ├── budgets.ts                   # CRUD de metas orçamentárias
│   ├── categories.ts                # CRUD de categorias personalizadas
│   ├── preferences.ts               # CRUD de preferências visuais e tema
│   └── transactions/                # Operações individuais de transação
├── public/                          # Ativos públicos estáticos
│   ├── favicon.svg                  # Logotipo vetorial de alta definição
│   └── favicon.png                  # Ícone de fallback
├── scripts/                         # Scripts utilitários de manutenção e testes
│   ├── createTestUser.ts            # Criação do usuário de testes oficial
│   ├── exportAllToDB.ts             # Exportação completa de mockups para o banco
│   ├── exportCategoriesToDB.ts      # Migração de categorias padrão
│   └── seedMockData.ts              # População rápida de dados demonstrativos
├── src/                             # Código-fonte principal da aplicação
│   ├── components/                  # Componentes de interface React
│   │   ├── dashboard/               # Widgets modulares do Dashboard
│   │   │   ├── CashFlowHero.tsx     # Hero banner de fluxo de caixa e poupança
│   │   │   ├── DashboardKPIs.tsx    # Cards executivos com comparativo histórico
│   │   │   ├── DashboardCharts.tsx  # Gráficos Recharts (Rosca e Barras)
│   │   │   ├── UpcomingBillsAlert.tsx # Alertas de vencimento iminente
│   │   │   ├── BudgetMonitoringWidget.tsx # Tetos orçamentários por categoria
│   │   │   ├── TopExpensesCard.tsx  # Destaque das 5 maiores despesas
│   │   │   └── DashboardTooltip.tsx # Tooltip customizado dos gráficos
│   │   ├── settings/                # Subtelas de Configurações
│   │   │   ├── tabs/                # Abas: Perfil, Aparência, Categorias, etc.
│   │   │   ├── ColorPickerModal.tsx # Modal com paleta não-RGB
│   │   │   └── IconPickerModal.tsx  # Modal seletor de ícones
│   │   ├── Auth.tsx                 # Login, cadastro e recuperação de senha
│   │   ├── Header.tsx               # Barra de navegação e filtros globais
│   │   ├── TransactionsTable.tsx    # Tabela com busca, ordenação e ações em massa
│   │   ├── NewTransactionModal.tsx  # Modal de cadastro de receitas e despesas
│   │   ├── Calculator.tsx           # Widget flutuante de calculadora
│   │   └── InactivityWarningModal.tsx # Modal de contagem regressiva de inatividade
│   ├── hooks/                       # Custom hooks reutilizáveis
│   │   ├── useTransactions.ts       # Gerenciamento de estado, cache e sincronização
│   │   └── useKeyboardShortcuts.ts  # Atalhos globais do teclado
│   ├── lib/                         # Helpers e bibliotecas utilitárias
│   │   ├── constants.ts             # Cores, etiquetas, ícones e metadados
│   │   ├── imageUtils.ts            # Compressão e manipulação client-side de imagens
│   │   ├── session.ts               # Telemetria e gestão de timeouts de sessão
│   │   └── utils.ts                 # Formatação de datas e moedas
│   ├── types.ts                     # Interfaces e definições de tipos TypeScript
│   └── App.tsx                      # Componente raiz e orquestrador de estado
├── Dockerfile                       # Build multistage conteinerizado
├── docker-compose.yml               # Orquestrador da aplicação e MongoDB
├── server.ts                        # Servidor unificado Express + Vite
└── package.json                     # Dependências e scripts npm
```

---

## 🚀 Como Executar o Projeto

### Pré-requisitos
- [Node.js](https://nodejs.org/) (versão 18 ou superior) ou [Docker](https://www.docker.com/)
- [MongoDB](https://www.mongodb.com/) (Instância local ou cluster na nuvem [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))

---

### Opção A: Execução Conteinerizada via Docker Compose (Recomendado)

A forma mais rápida de subir todo o ecossistema (aplicação + banco de dados MongoDB 4.4) em containers isolados:

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/rafaelmm16/Planilha-de-Financas.git
   cd Planilha-de-Financas
   ```

2. **Inicie os containers:**
   ```bash
   docker compose up --build -d
   ```

3. **Acesse no navegador:**
   - URL: **`http://localhost:3000`**

4. **Para parar a execução:**
   ```bash
   docker compose down
   ```

---

### Opção B: Execução Local com Node.js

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
| **Conteúdo Inicial** | Categorias personalizadas, tetos orçamentários e transações simuladas |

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
| <kbd>2</kbd> | Ir para a aba **Lançamentos (Tabela de Faturas)** |
| <kbd>3</kbd> | Ir para a aba **Configurações** |
| <kbd>Esc</kbd> | Fechar qualquer modal ativo |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | Salvar / Confirmar formulário no modal de lançamento |
| <kbd>Ctrl</kbd> + <kbd>S</kbd> | Salvar preferências na tela de configurações |

> ℹ️ *Os atalhos de navegação são suspensos automaticamente enquanto você estiver digitando em campos de texto ou formulários.*

---

## 📡 Referência da API REST

A API do servidor Express expõe rotas seguras e padronizadas:

### Autenticação & Perfil (`/api/auth`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | ❌ | Cadastra um novo usuário com dados iniciais |
| `POST` | `/api/auth/login` | ❌ | Autentica o usuário e retorna o token JWT |
| `GET` | `/api/auth/verify` | ✅ | Valida a autenticidade e expiração do token |
| `GET` | `/api/auth/profile` | ✅ | Retorna o perfil completo do usuário |
| `PUT` | `/api/auth/profile` | ✅ | Atualiza dados cadastrais, cargo, bio e avatar |
| `POST` | `/api/auth/forgot-password` | ❌ | Gera e envia código OTP de recuperação por e-mail |
| `POST` | `/api/auth/reset-password` | ❌ | Valida o código OTP e redefine a senha do usuário |

### Transações & Lançamentos (`/api/transactions`)
| Método | Endpoint | Protegido | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/transactions` | ✅ | Lista transações com suporte a filtros e ordenação |
| `POST` | `/api/transactions` | ✅ | Cria uma nova transação (à vista, fixa ou parcelada) |
| `PUT` | `/api/transactions/:id` | ✅ | Atualiza dados de uma transação específica |
| `DELETE` | `/api/transactions/:id` | ✅ | Remove uma transação |
| `POST` | `/api/transactions/bulk` | ✅ | Executa exclusão ou atualização em lote |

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
| `GET` / `POST` | `/api/categories` | ✅ | Consulta e atualização das categorias do usuário |
| `GET` / `POST` | `/api/budgets` | ✅ | Consulta e ajuste dos limites orçamentários |
| `GET` / `POST` | `/api/accounts` | ✅ | Gestão das formas de pagamento e contas cadastradas |
| `GET` / `POST` | `/api/preferences` | ✅ | Sincronização de preferências visuais e de sessão |

---

## 📧 Configuração de E-mail (SMTP)

O serviço de recuperação de senha envia um e-mail com design moderno e código OTP de uso único. Para ativar em produção ou ambiente pessoal, configure as credenciais no seu arquivo `.env`:

```env
# Exemplo com Gmail (Requer Senha de Aplicativo 2FA)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu.email@gmail.com
SMTP_PASS=sua_senha_de_aplicativo_de_16_digitos
SMTP_FROM="Finanças Pessoal" <seu.email@gmail.com>
```

### Outros Provedores Homologados:
- **Outlook / Office 365:** `SMTP_HOST=smtp.office365.com` (Porta `587`)
- **Brevo (Sendinblue):** `SMTP_HOST=smtp-relay.brevo.com` (Porta `587`)
- **AWS SES / Resend / Mailgun:** Preencha seus hosts e chaves SMTP correspondentes.

> 🧪 **Simulação de Testes (Fallback Automático):** Caso nenhuma variável `SMTP_*` seja configurada, o sistema gera automaticamente uma conta de testes efêmera no **Ethereal Mail** e exibe o link do e-mail simulado e o código OTP diretamente no console do servidor.

---

## 📜 Scripts do Projeto

Todos os comandos essenciais para desenvolvimento, build e manutenção:

```bash
# Desenvolvimento com Hot-Reload (Vite + Express)
npm run dev

# Validação estática de tipos TypeScript
npm run lint

# Criação de bundle de produção otimizado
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

- **Proteção de Credenciais:** Hashes gerados com salt criptográfico de alta complexidade.
- **Isolamento por Usuário:** Todas as consultas no banco de dados aplicam o identificador exclusivo `userId` extraído diretamente do token verificado.
- **Higienização de Entradas:** Sanitização contra operadores maliciosos de injeção MongoDB (`$gt`, `$ne`, etc.).
- **Tolerância a Falhas e Modo Offline:** Em caso de perda momentânea de conexão com o banco, o cliente mantém a operabilidade via cache local persistido.

---

## 📄 Licença

Este projeto é distribuído sob a licença **MIT**. Você é livre para utilizar, modificar e distribuir este software para fins pessoais, educacionais ou comerciais.

<div align="center">
  <sub>Construído com excelência visual, React 19, TypeScript e Express 5. Desenvolvido para simplificar sua vida financeira.</sub>
</div>
