# Política de Segurança e Gestão de Vulnerabilidades

## 1. Versões Suportadas

| Versão | Status de Segurança |
| ------ | ------------------- |
| `2.6.x` | Suportada ativamente |
| `< 2.6.0` | Sem suporte — atualize para a versão mais recente |

## 2. Como Reportar uma Vulnerabilidade

Se você encontrar qualquer falha de segurança (autenticação, controle de acesso, XSS, NoSQL injection, vazamento de dados ou exposição de segredos):

- **Não abra uma issue pública** contendo detalhes exploráveis.
- Envie um relatório privado para o canal configurado em `VITE_DPO_EMAIL` / `VITE_SUPPORT_EMAIL` (ou via *GitHub Security Advisories* no repositório).
- Inclua: descrição da vulnerabilidade, passos mínimos de reprodução, impacto estimado e, se possível, sugestão de correção.

## 3. Prazos de Resposta (SLA por Severidade)

| Severidade | Confirmação Inicial | Mitigação / Correção Alvo |
| ---------- | ------------------- | ------------------------- |
| **Crítica** (CVSS 9.0–10.0) | Até 12 horas | Até 24 horas |
| **Alta** (CVSS 7.0–8.9) | Até 24 horas | Até 72 horas |
| **Média** (CVSS 4.0–6.9) | Até 3 dias úteis | Até 14 dias |
| **Baixa** (CVSS 0.1–3.9) | Até 5 dias úteis | Próximo ciclo de release |

## 4. Plano de Resposta e Notificação de Incidentes (LGPD)

1. **Detecção & Triagem:** análise de eventos estruturados (`level: "security"`) e alertas de taxa/erro.
2. **Contenção Imediata:**
   - Rotação emergencial de `JWT_SECRET` (invalida todos os tokens em circulação imediatamente).
   - Revogação de sessões por usuário via incremento de `tokenVersion` (`POST /api/auth/logout-all`).
   - Rotação de credenciais afetadas (`MONGODB_URI`, `RESEND_API_KEY`, `SMTP_PASS`, `DATA_ENCRYPTION_KEY`).
   - Bloqueio de IPs abusivos no Edge/WAF da Vercel.
3. **Notificação Legal (Resolução CD/ANPD nº 15/2024):**
   - Incidentes com risco ou dano relevante aos titulares são comunicados à **ANPD** e aos **titulares afetados em até 3 (três) dias úteis** a partir da ciência, contendo descrição dos dados afetados, medidas técnicas aplicadas e orientações de proteção.
4. **Pós-Incidente:** análise de causa raiz (*post-mortem*), novos testes automatizados de regressão de segurança e atualização da matriz em [`docs/SECURITY_AND_COMPLIANCE.md`](docs/SECURITY_AND_COMPLIANCE.md).

## 5. Rotação e Higiene de Segredos

- Nunca versione `.env` ou `.env.local` (listados no `.gitignore`).
- Utilize `JWT_SECRET` aleatório com no mínimo **32 bytes** (`openssl rand -hex 32`).
- Configure `DATA_ENCRYPTION_KEY` (32 bytes em hex/base64) para criptografia adicional AES-256-GCM em camada de aplicação.
- Ative MFA obrigatório em todas as contas administrativas (GitHub, Vercel, MongoDB Atlas, Resend/SMTP).
