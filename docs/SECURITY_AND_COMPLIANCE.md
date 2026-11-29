# Guia de Segurança, LGPD, Consumidor e Conformidade em Produção

Este documento consolida os **40 controles técnicos, jurídicos e operacionais** implementados no **Finanças Pessoal**, mapeando cada item diretamente para o código-fonte, configurações e rotinas operacionais.

---

## Matriz Completa de Conformidade (40/40)

### 1. Segurança e Proteção (Itens 1–10)

| # | Requisito | Implementação no Projeto | Referência |
| - | --------- | ------------------------ | ---------- |
| 1 | **Autenticação segura** | JWT `HS256` com `iss`, `aud`, `sub`, `jti`; revogação imediata via `tokenVersion` verificada no banco em **todas** as rotas; bloqueio persistente de força bruta no MongoDB (5 tentativas → 15 min); comparação dummy `bcrypt` anti-timing enumeration; OTP CSPRNG de 6 dígitos com expiração de 15 min e lockout; alteração de senha autenticada (`/api/auth/change-password`) e desconexão global (`/api/auth/logout-all`). | `api/_lib/auth.ts`, `api/_lib/services.ts`, `api/_lib/http.ts`, `server/middleware/auth.ts` |
| 2 | **Controle de acesso** | Isolamento estrito por `userId` derivado exclusivamente do JWT verificado em todas as 11 coleções (zero IDOR); rejeição de contas excluídas (`!userDoc` → `401`); modo opcional `SINGLE_OWNER_ONLY=true`. | `api/_lib/services.ts`, `api/_lib/auth.ts` |
| 3 | **Criptografia de dados** | Criptografia em trânsito (TLS) + criptografia em repouso do MongoDB Atlas + módulo opcional **AES-256-GCM** (`DATA_ENCRYPTION_KEY`) para campos sensíveis (`phone`, `bio`, `occupation`, `notes.content`); `select: false` nos campos sensíveis do `UserModel`; limpeza integral do `localStorage` no logout (`clearSession()`). | `api/_lib/crypto.ts`, `api/_lib/models.ts`, `src/lib/session.ts` |
| 4 | **HTTPS / TLS** | Redirecionamento automático `301` de HTTP → HTTPS atrás de proxy reverso no Express (`x-forwarded-proto`); HSTS com `max-age=63072000; includeSubDomains; preload`; diretiva CSP `upgrade-insecure-requests`. | `vercel.json`, `server.ts` |
| 5 | **Hashing de senhas** | `bcryptjs` com custo `12` (`BCRYPT_ROUNDS = 12`); política de senha forte (8–128 caracteres, exigindo letras e números); limite máximo de 128 caracteres anti-DoS. | `api/_lib/services.ts`, `api/_lib/validators.ts`, `src/components/Auth.tsx` |
| 6 | **SQL / NoSQL Injection** | Sanitização recursiva `stripMongoOperators` com trava de profundidade máxima (`MAX_SANITIZE_DEPTH = 12`) removendo chaves `$`, `.` e prototype pollution (`__proto__`, `constructor`, `prototype`) no Express e na Vercel; validação estrita de ObjectId (24 hex chars); zero uso de `$where`/`$regex`; whitelisting explícito em todos os serviços. | `api/_lib/db.ts`, `api/_lib/validators.ts`, `api/_lib/services.ts` |
| 7 | **XSS / CSRF** | Zero uso de `dangerouslySetInnerHTML`/`innerHTML`/`eval`; URLs validadas por allowlist `http:`/`https:` (`safeLinks.ts`); bloqueio de SVG em uploads/anexos; autenticação via Bearer token (imune a CSRF por cookie ambiente); CSP completa na Vercel e Helmet no Express; `Cache-Control: no-store` em todas as APIs; CORS restrito por allowlist sem refletir `Origin` malicioso. | `vercel.json`, `server.ts`, `api/_lib/http.ts`, `src/lib/safeLinks.ts` |
| 8 | **Rate Limiting** | Rate limiting aplicado em **todas** as rotas Express (com limites mais rígidos por rota de auth: login 25/15m, register 10/15m, forgot-password 10/15m) e em **todas** as Vercel Serverless Functions (`enforceServerlessRateLimit`), usando cabeçalhos confiáveis de borda (`x-vercel-forwarded-for`, `x-real-ip`) + lockout persistente em banco no login e OTP. | `server.ts`, `api/_lib/http.ts`, `api/*.ts` |
| 9 | **Proteção de APIs** | Limite de payload reduzido (`64kb`) nas rotas públicas `/api/auth`, `10mb` apenas nas rotas autenticadas; validação de método HTTP (`405`), cabeçalhos `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` e respostas de erro genéricas sem vazar stack traces. | `server.ts`, `api/_lib/http.ts`, `api/*.ts` |
| 10 | **Auditoria de dependências** | `npm audit --omit=dev` com **0 vulnerabilidades em produção** (patches aplicados em `mongoose`, `body-parser`, `ip-address`, `qs`); script `npm run audit:prod` e verificação automática semanal e por PR no GitHub Actions. | `package.json`, `.github/workflows/security-ci.yml` |

---

### 2. LGPD e Privacidade (Itens 11–20)

| # | Requisito | Implementação no Projeto | Referência |
| - | --------- | ------------------------ | ---------- |
| 11 | **Política de Privacidade** | Página pública indexável `/privacidade` detalhando controlador, DPO, dados coletados, bases legais, retenção, operadores, direitos e incidentes. | `src/components/PublicLegalPage.tsx` |
| 12 | **Bases legais** | Mapeamento explícito por categoria de dado conforme Art. 7º da LGPD (Execução de contrato, Consentimento opt-in, Legítimo interesse/Segurança e Cumprimento legal). | `src/components/PublicLegalPage.tsx` |
| 13 | **Minimização de dados** | Apenas e-mail e senha são obrigatórios; perfil estendido é opcional; nunca solicita CPF, senhas bancárias, CVV ou Open Finance; limpeza total do cache local ao encerrar sessão. | `api/_lib/models.ts`, `src/lib/session.ts`, `src/components/PublicLegalPage.tsx` |
| 14 | **Finalidades documentadas** | Tabela pública correlacionando Dado → Finalidade → Base Legal → Prazo de Retenção. | `src/components/PublicLegalPage.tsx` |
| 15 | **Gestão de consentimento** | Checkbox de aceite de termos **desmarcado por padrão** no cadastro (opt-in real) gravando `termsAcceptedAt` e `privacyPolicyVersion` no banco; banner e modal granular de consentimento sem dark patterns; Google AdSense bloqueado até opt-in explícito. | `src/lib/consent.ts`, `src/components/ui/CookieConsentBanner.tsx`, `src/components/ui/AdSlot.tsx`, `src/components/Auth.tsx` |
| 16 | **Política de Cookies** | Página pública dedicada `/cookies` com inventário das chaves `localStorage`, PWA e cookies opcionais do Google AdSense, além de botão direto para a Central de Preferências. | `src/components/PublicLegalPage.tsx`, `vercel.json` |
| 17 | **Direitos dos titulares** | Autoatendimento no app para acesso/portabilidade em JSON completo (incluindo perfil e metadados de consentimento), correção, revogação de consentimento e exclusão definitiva, além de canal DPO visível. | `src/components/settings/tabs/DadosTab.tsx`, `src/lib/settings.ts` |
| 18 | **Exclusão de dados** | Endpoint `DELETE /api/auth/account` com confirmação por senha que elimina definitivamente o usuário e todos os seus documentos nas 11 coleções do MongoDB + limpa `localStorage`. | `api/_lib/services.ts`, `api/auth/[action].ts`, `server/routes/auth.ts`, `src/components/settings/tabs/DadosTab.tsx` |
| 19 | **Retenção de dados** | Prazos documentados por categoria (conta ativa até exclusão; OTP 15 min; rate limit 15 min; backups rotacionados com retenção configurável). | `src/components/PublicLegalPage.tsx`, `scripts/backupDatabase.ts` |
| 20 | **Contratos com operadores** | Registro público dos suboperadores (MongoDB Atlas, Vercel, Resend/SMTP, Google AdSense opcional) com referência a DPAs e cláusulas contratuais padrão. | `src/components/PublicLegalPage.tsx` |

---

### 3. Consumidor e Negócios (Itens 21–30)

| # | Requisito | Implementação no Projeto | Referência |
| - | --------- | ------------------------ | ---------- |
| 21 | **Termos de Uso** | Página pública `/termos` alinhada ao CDC (Lei nº 8.078/1990), Marco Civil da Internet e LGPD. | `src/components/PublicLegalPage.tsx` |
| 22 | **Transparência de preços** | Declaração clara de que o serviço é 100% gratuito (R$ 0,00), sem taxas ocultas, com compromisso de exibição clara em BRL antes de qualquer futuro plano pago. | `src/components/PublicLegalPage.tsx` |
| 23 | **Cobranças transparentes** | Nenhum cartão solicitado no cadastro; nenhuma cobrança automática; compromisso de recibo detalhado e confirmação expressa caso existam planos futuros. | `src/components/PublicLegalPage.tsx` |
| 24 | **Cancelamento de assinaturas** | Encerramento imediato de conta no próprio app sem atrito; compromisso de cancelamento online simplificado e sem multa de fidelidade em eventuais planos futuros. | `src/components/PublicLegalPage.tsx`, `src/components/settings/tabs/DadosTab.tsx` |
| 25 | **Política de reembolso** | Garantia expressa do direito de arrependimento de 7 dias corridos (CDC Art. 49) com reembolso integral em eventuais contratações pagas futuras. | `src/components/PublicLegalPage.tsx` |
| 26 | **Identificação do fornecedor** | Nome do responsável, identificação cadastral e e-mails de suporte/DPO configuráveis via variáveis `VITE_PROVIDER_NAME`, `VITE_PROVIDER_DOC`, `VITE_SUPPORT_EMAIL` e `VITE_DPO_EMAIL`, exibidos em `/sobre`, `/termos` e `/privacidade`. | `src/lib/constants.ts`, `.env.example`, `src/components/PublicLegalPage.tsx` |
| 27 | **Publicidade transparente** | Todos os blocos de anúncio exibem o rótulo visível **"Publicidade"** e link direto para **"Preferências de anúncios"**, carregados apenas após opt-in de cookies de publicidade. | `src/components/ui/AdSlot.tsx`, `src/lib/adsense.ts` |
| 28 | **Depoimentos autênticos** | Zero depoimentos fictícios, notas fabricadas ou contadores artificiais no app; compromisso declarado em `/sobre` e `/termos`. | `src/components/PublicLegalPage.tsx` |
| 29 | **Licenças de uso** | Licença pessoal de uso definida nos Termos de Uso + atribuição clara das bibliotecas open-source utilizadas (React, Vite, Tailwind, Lucide, Recharts, Express, Mongoose). | `src/components/PublicLegalPage.tsx` |
| 30 | **Transparência sobre IA** | Declaração transparente de que a categorização e projeções são 100% determinísticas/matemáticas — sem IA/LLM opaca nem decisão automatizada de crédito (LGPD Art. 20). | `src/components/PublicLegalPage.tsx` |

---

### 4. Produção e Responsabilidade (Itens 31–40)

| # | Requisito | Implementação no Projeto | Referência |
| - | --------- | ------------------------ | ---------- |
| 31 | **Backups automatizados** | Script CLI `npm run db:backup` (`scripts/backupDatabase.ts`) com rotação automática por retenção (padrão 14 dias) + recomendação de Cloud Backup Snapshots diários no MongoDB Atlas + exportação JSON pelo usuário. | `scripts/backupDatabase.ts`, `package.json` |
| 32 | **Logs seguros** | Módulo `api/_lib/logger.ts` que mascara e-mails (`r***@dominio.com`), redige tokens/senhas/URIs, remove objetos crus de erro e bloqueia impressão de OTP fora de `LOCAL_DEV_SHOW_OTP=true`. | `api/_lib/logger.ts`, `api/_lib/emailService.ts`, `api/_lib/http.ts`, `server.ts` |
| 33 | **Monitoramento de ameaças** | Telemetria estruturada em JSON (`level: "security"`) para eventos `auth.login_failed`, `auth.account_locked`, `auth.token_rejected`, `auth.password_changed`, `auth.sessions_revoked`, `auth.account_deleted`, `security.rate_limited` e `security.cors_blocked`, pronta para Log Drains (Vercel/Datadog/BetterStack/Sentry). | `api/_lib/logger.ts`, `api/_lib/services.ts`, `api/_lib/http.ts` |
| 34 | **Resposta a incidentes** | Playbook documentado de detecção, contenção, rotação de segredos, revogação global de JWTs e pós-incidente. | `SECURITY.md` |
| 35 | **Notificação de incidentes** | Procedimento alinhado à Resolução CD/ANPD nº 15/2024 (comunicação à ANPD e titulares em até 3 dias úteis). | `SECURITY.md`, `src/components/PublicLegalPage.tsx` |
| 36 | **Testes de segurança** | Suítes automatizadas cobrindo NoSQL injection, profundidade máxima de payload, prototype pollution, ObjectId estrito, força de senha, AES-256-GCM (round-trip e adulteração), mascaramento de logs, JWT claims/revogação, rate limiting e opt-in de consentimento. | `api/_lib/__tests__/security.test.ts`, `src/lib/__tests__/consent.test.ts` |
| 37 | **Revisão de código** | Pipeline CI automatizado executando `tsc --noEmit`, `vitest run`, `npm run build` e `npm audit --omit=dev` em todo push/PR + checklist de revisão abaixo. | `.github/workflows/security-ci.yml` |
| 38 | **Privilégios administrativos** | Princípio do menor privilégio: usuário MongoDB restrito a `readWrite` no banco da aplicação, MFA obrigatório em GitHub/Vercel/Atlas/Resend, zero rotas administrativas ocultas, separação de ambientes dev/prod. | Seção Operacional abaixo |
| 39 | **Gestão de vulnerabilidades** | `SECURITY.md` com canal de reporte e SLAs por severidade + auditoria semanal automática de dependências no GitHub Actions. | `SECURITY.md`, `.github/workflows/security-ci.yml` |
| 40 | **Auditoria de conformidade** | Matriz viva dos 40 itens + rotina trimestral de revisão de conformidade, restauração de backup e rotação de chaves. | Este documento |

---

## Rotinas Operacionais de Produção

### A. Privilégios Administrativos (Item 38)
1. **MongoDB Atlas:** crie um usuário dedicado para a aplicação com permissão apenas `readWrite` no banco `planilha_financas` (nunca use `atlasAdmin` na string `MONGODB_URI` de produção).
2. **MFA Obrigatório:** mantenha autenticação em dois fatores (TOTP/Passkey) ativa em Vercel, MongoDB Atlas, GitHub e provedor de e-mail (Resend/SMTP).
3. **Separação de Ambientes:** utilize bancos e chaves (`JWT_SECRET`, `DATA_ENCRYPTION_KEY`) completamente distintos entre desenvolvimento, preview e produção.

### B. Alertas Recomendados de Monitoramento de Ameaças (Item 33)
Configure no Vercel Log Drains (ou Datadog / BetterStack / Axiom) alertas sobre logs JSON onde `level == "security"`:
- **`auth.account_locked` ≥ 3 eventos em 15 min:** possível ataque de força bruta ou credential stuffing.
- **`security.rate_limited` ≥ 20 eventos em 5 min:** possível varredura automatizada ou DDoS de camada 7.
- **`auth.token_rejected` em pico repentino:** possível reutilização de token revogado/vazado.

### C. Checklist de Revisão de Código de Segurança (Item 37)
Antes de aprovar qualquer Pull Request:
- [ ] Toda nova rota autenticada usa `requireAuthenticatedSession` (Vercel) ou `authenticateToken` (Express) com verificação de `tokenVersion`.
- [ ] Toda consulta/escrita no MongoDB filtra estritamente por `userId` vindo do JWT.
- [ ] Todos os campos aceitos passam por whitelisting em `api/_lib/validators.ts`.
- [ ] Nenhum segredo, token, senha ou e-mail completo é gravado em logs (`api/_lib/logger.ts`).
- [ ] Nenhum script de terceiros é carregado sem respeitar `src/lib/consent.ts`.
- [ ] `npm run security:check` passou sem erros.

### D. Calendário de Auditoria de Conformidade (Item 40)
- **Semanal (Automático via CI):** auditoria de dependências (`npm audit --omit=dev`).
- **Mensal:** verificação de backups do MongoDB Atlas / `npm run db:backup` e teste de restauração em banco de staging.
- **Trimestral:** revisão desta matriz de 40 itens, revisão de acessos administrativos (Vercel/Atlas/GitHub) e atualização da Política de Privacidade/Termos caso novos recursos ou operadores sejam adicionados.
