import { describe, it, expect, vi, afterEach } from 'vitest';
import { DEFAULT_PRODUCTION_API_URL, normalizeApiBaseUrl, resolveApiUrl } from '../apiBase';
import { isOriginAllowedForServerless } from '../../../api/_lib/http';

describe('API base & CORS para APK embarcado (Capacitor)', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    vi.restoreAllMocks();
  });

  it('usa o domínio oficial de produção como fallback padrão da API', () => {
    expect(DEFAULT_PRODUCTION_API_URL).toBe('https://www.osfinance.com.br');
  });

  it('normaliza URLs HTTPS válidas e rejeita HTTP inseguro externo', () => {
    expect(normalizeApiBaseUrl('https://www.osfinance.com.br///')).toBe(
      'https://www.osfinance.com.br'
    );
    expect(normalizeApiBaseUrl('http://10.0.2.2:3000/')).toBe('http://10.0.2.2:3000');
    expect(normalizeApiBaseUrl('http://localhost:3000')).toBe('http://localhost:3000');
    expect(normalizeApiBaseUrl('http://evil.example.com')).toBe('');
    expect(normalizeApiBaseUrl('javascript:alert(1)')).toBe('');
    expect(normalizeApiBaseUrl('')).toBe('');
  });

  it('reescreve apenas rotas /api/* quando baseUrl está ativa', () => {
    const base = 'https://www.osfinance.com.br';
    expect(resolveApiUrl('/api/transactions', base)).toBe(
      'https://www.osfinance.com.br/api/transactions'
    );
    expect(resolveApiUrl('/api/auth/login', base)).toBe(
      'https://www.osfinance.com.br/api/auth/login'
    );
    expect(resolveApiUrl('/api?ping=1', base)).toBe(
      'https://www.osfinance.com.br/api?ping=1'
    );
    // Assets estáticos e URLs externas nunca são alterados
    expect(resolveApiUrl('/favicon.png', base)).toBe('/favicon.png');
    expect(resolveApiUrl('https://fonts.googleapis.com/css2', base)).toBe(
      'https://fonts.googleapis.com/css2'
    );
    // Na web sem baseUrl mantém relativo
    expect(resolveApiUrl('/api/transactions', '')).toBe('/api/transactions');
  });

  it('permite origens nativas seguras do Capacitor no CORS serverless e bloqueia HTTP em produção', () => {
    process.env.NODE_ENV = 'production';
    expect(isOriginAllowedForServerless('https://localhost')).toBe(true);
    expect(isOriginAllowedForServerless('capacitor://localhost')).toBe(true);
    expect(isOriginAllowedForServerless('http://localhost')).toBe(false);
    expect(isOriginAllowedForServerless('https://malicious-site.example')).toBe(false);

    process.env.NODE_ENV = 'development';
    expect(isOriginAllowedForServerless('http://localhost')).toBe(true);
  });
});
