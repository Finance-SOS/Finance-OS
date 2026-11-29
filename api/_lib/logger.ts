/**
 * Utilitários de logging seguro e telemetria de segurança (Itens 32 e 33).
 * - Mascara e-mails e remove chaves sensíveis (senhas, tokens, headers de auth, URIs).
 * - Emite eventos estruturados em JSON para monitoramento de ameaças e alertas em produção.
 */

const SENSITIVE_KEY_RE =
  /pass(word)?|secret|token|authorization|cookie|api[-_]?key|resetcode|mongodb[_-]?uri|private[_-]?key|smtp[_-]?pass/i;

export type SecurityEventType =
  | 'auth.login_failed'
  | 'auth.account_locked'
  | 'auth.login_success'
  | 'auth.register_success'
  | 'auth.password_changed'
  | 'auth.password_reset'
  | 'auth.sessions_revoked'
  | 'auth.account_deleted'
  | 'auth.token_rejected'
  | 'security.rate_limited'
  | 'security.cors_blocked';

export function maskEmail(email: unknown): string {
  if (typeof email !== 'string') return '***';
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return '***';
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  if (!domain) return '***';
  const visiblePrefix = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visiblePrefix}***@${domain}`;
}

export function redactSensitive(value: unknown, depth = 0): unknown {
  if (depth > 5) return '[Truncated]';
  if (value === null || value === undefined) return value;

  if (typeof value === 'string') {
    // Redact Bearer tokens or MongoDB connection strings embedded in strings
    return value
      .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
      .replace(/mongodb(\+srv)?:\/\/[^/\s]+/gi, 'mongodb$1://[REDACTED]')
      .slice(0, 500);
  }

  if (typeof value === 'number' || typeof value === 'boolean') return value;

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactSensitive(value.message, depth + 1),
    };
  }

  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactSensitive(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_RE.test(key)) {
        out[key] = '[REDACTED]';
      } else if (key.toLowerCase().includes('email') && typeof val === 'string') {
        out[key] = maskEmail(val);
      } else {
        out[key] = redactSensitive(val, depth + 1);
      }
    }
    return out;
  }

  return String(value);
}

export function safeLogInfo(context: string, message: string, meta?: Record<string, unknown>): void {
  if (meta) {
    console.log(`[${context}] ${message}`, redactSensitive(meta));
  } else {
    console.log(`[${context}] ${message}`);
  }
}

export function safeLogWarn(context: string, message: string, meta?: Record<string, unknown>): void {
  if (meta) {
    console.warn(`[${context}] ${message}`, redactSensitive(meta));
  } else {
    console.warn(`[${context}] ${message}`);
  }
}

export function safeLogError(context: string, error: unknown, meta?: Record<string, unknown>): void {
  const safeErr =
    error instanceof Error
      ? { name: error.name, message: redactSensitive(error.message) }
      : { message: redactSensitive(String(error)) };

  const payload = meta ? { error: safeErr, ...(redactSensitive(meta) as Record<string, unknown>) } : { error: safeErr };
  console.error(`[${context}]`, JSON.stringify(payload));
}

export function safeLogSecurityEvent(
  event: SecurityEventType,
  meta: Record<string, unknown> = {}
): void {
  const entry = {
    level: 'security',
    event,
    timestamp: new Date().toISOString(),
    ...(redactSensitive(meta) as Record<string, unknown>),
  };
  console.warn(JSON.stringify(entry));
}
