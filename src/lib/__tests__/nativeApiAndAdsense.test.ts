import { describe, it, expect, vi, afterEach } from 'vitest';
import { normalizeApiBaseUrl, resolveApiUrl } from '../apiBase';
import { isOriginAllowedForServerless } from '../../../api/_lib/http';

describe('API base & CORS para APK embarcado (Capacitor)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normaliza URLs HTTPS válidas e rejeita HTTP inseguro externo', () => {
    expect(normalizeApiBaseUrl('https://planilha-de-financas.vercel.app///')).toBe(
      'https://planilha-de-financas.vercel.app'
    );
    expect(normalizeApiBaseUrl('http://10.0.2.2:3000/')).toBe('http://10.0.2.2:3000');
    expect(normalizeApiBaseUrl('http://localhost:3000')).toBe('http://localhost:3000');
    expect(normalizeApiBaseUrl('http://evil.example.com')).toBe('');
    expect(normalizeApiBaseUrl('javascript:alert(1)')).toBe('');
    expect(normalizeApiBaseUrl('')).toBe('');
  });

  it('reescreve apenas rotas /api/* quando baseUrl está ativa', () => {
    const base = 'https://planilha-de-financas.vercel.app';
    expect(resolveApiUrl('/api/transactions', base)).toBe(
      'https://planilha-de-financas.vercel.app/api/transactions'
    );
    expect(resolveApiUrl('/api/auth/login', base)).toBe(
      'https://planilha-de-financas.vercel.app/api/auth/login'
    );
    expect(resolveApiUrl('/api?ping=1', base)).toBe(
      'https://planilha-de-financas.vercel.app/api?ping=1'
    );
    // Assets estáticos e URLs externas nunca são alterados
    expect(resolveApiUrl('/favicon.png', base)).toBe('/favicon.png');
    expect(resolveApiUrl('https://fonts.googleapis.com/css2', base)).toBe(
      'https://fonts.googleapis.com/css2'
    );
    // Na web sem baseUrl mantém relativo
    expect(resolveApiUrl('/api/transactions', '')).toBe('/api/transactions');
  });

  it('permite origens nativas do Capacitor no CORS serverless sem liberar domínios arbitrários', () => {
    expect(isOriginAllowedForServerless('https://localhost')).toBe(true);
    expect(isOriginAllowedForServerless('http://localhost')).toBe(true);
    expect(isOriginAllowedForServerless('capacitor://localhost')).toBe(true);
    expect(isOriginAllowedForServerless('https://malicious-site.example')).toBe(false);
  });
});
