import { getSessionLogoutReason } from '../../lib/session';

export async function parseJsonSafe(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return { error: `Resposta inesperada do servidor (HTTP ${response.status}).` };
  }
}

export async function fetchAuthWith503Retry(url: string, init: RequestInit): Promise<Response> {
  let res = await fetch(url, { cache: 'no-store', ...init });
  if (res.status === 503) {
    await new Promise((resolve) => setTimeout(resolve, 650));
    res = await fetch(url, { cache: 'no-store', ...init });
  }
  return res;
}

export function getInitialSessionExpiredNotice(): string | null {
  const reason = getSessionLogoutReason();
  if (reason === 'inactivity') {
    return 'Sua sessão foi encerrada por inatividade para proteção dos seus dados.';
  }
  if (reason === 'max_time') {
    return 'O tempo limite da sua sessão expirou. Entre novamente para continuar.';
  }
  if (reason === 'server') {
    return 'Sua sessão expirou no servidor. Autentique-se novamente.';
  }
  return null;
}

export async function requestForgotPassword(email: string): Promise<string> {
  const response = await fetchAuthWith503Retry('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(String(data.error || 'Falha ao solicitar código de recuperação.'));
  }
  return String(data.message || 'Código enviado para o seu e-mail.');
}

export async function requestResetPassword(payload: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<Record<string, unknown>> {
  const response = await fetchAuthWith503Retry('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(String(data.error || 'Falha ao redefinir senha.'));
  }
  return data;
}

export async function requestRegister(payload: {
  name: string;
  email: string;
  password: string;
  rememberMe: boolean;
  privacyPolicyVersion: string;
}): Promise<Record<string, unknown>> {
  const response = await fetchAuthWith503Retry('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      acceptedTerms: true,
    }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(String(data.error || 'Falha ao criar conta.'));
  }
  return data;
}

export async function requestLogin(payload: {
  email: string;
  password: string;
  rememberMe: boolean;
}): Promise<Record<string, unknown>> {
  const response = await fetchAuthWith503Retry('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(String(data.error || 'E-mail ou senha incorretos.'));
  }
  return data;
}

let cachedGoogleClientId: string | null = null;

export async function fetchGoogleAuthClientId(): Promise<string> {
  const envClientId =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_GOOGLE_CLIENT_ID
      ? String(import.meta.env.VITE_GOOGLE_CLIENT_ID).trim()
      : '';
  if (envClientId) {
    cachedGoogleClientId = envClientId;
    return envClientId;
  }

  if (cachedGoogleClientId !== null) {
    return cachedGoogleClientId;
  }

  try {
    const response = await fetch('/api/auth/google-config', { cache: 'no-store' });
    if (!response.ok) return '';
    const data = await parseJsonSafe(response);
    const clientId = typeof data.clientId === 'string' ? data.clientId.trim() : '';
    cachedGoogleClientId = clientId;
    return clientId;
  } catch {
    return '';
  }
}

export async function requestGoogleLogin(payload: {
  credential: string;
  rememberMe: boolean;
  privacyPolicyVersion: string;
}): Promise<Record<string, unknown>> {
  const response = await fetchAuthWith503Retry('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(String(data.error || 'Falha ao autenticar com o Google.'));
  }
  return data;
}
