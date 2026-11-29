import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import jwt from 'jsonwebtoken';
import type { IncomingMessage } from 'http';
import {
  getOwnerEmail,
  isOwnerEmail,
  isSingleOwnerMode,
  isEmailAuthorized,
  authenticateToken,
  getJwtSecret,
  signAuthToken,
  hashResetCode,
  verifyResetCode,
  isTokenVersionValid,
} from '../auth';

describe('Auth access control (Multi-user padrão & SINGLE_OWNER_ONLY opcional)', () => {
  const originalOwner = process.env.OWNER_EMAIL;
  const originalSingle = process.env.SINGLE_OWNER_ONLY;
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test_secret_for_unit_tests_only';
    delete process.env.SINGLE_OWNER_ONLY;
    delete process.env.OWNER_EMAIL;
  });

  afterEach(() => {
    if (originalOwner === undefined) delete process.env.OWNER_EMAIL;
    else process.env.OWNER_EMAIL = originalOwner;

    if (originalSingle === undefined) delete process.env.SINGLE_OWNER_ONLY;
    else process.env.SINGLE_OWNER_ONLY = originalSingle;

    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  it('opera em modo multiusuário por padrão, aceitando qualquer e-mail válido com JWT assinado', () => {
    expect(isSingleOwnerMode()).toBe(false);
    expect(isEmailAuthorized('maria@exemplo.com')).toBe(true);
    expect(isEmailAuthorized('joao@dominio.com.br')).toBe(true);
    expect(isEmailAuthorized('invalido')).toBe(false);

    const token = signAuthToken({ userId: 'u-42', email: 'maria@exemplo.com', tokenVersion: 1 });
    const req = { headers: { authorization: `Bearer ${token}` } } as IncomingMessage;
    const payload = authenticateToken(req);
    expect(payload?.userId).toBe('u-42');
    expect(payload?.email).toBe('maria@exemplo.com');
    expect(payload?.tokenVersion).toBe(1);
  });

  it('bloqueia acesso (fail-closed) quando SINGLE_OWNER_ONLY=true e OWNER_EMAIL não está configurado', () => {
    process.env.SINGLE_OWNER_ONLY = 'true';
    expect(isSingleOwnerMode()).toBe(true);
    expect(getOwnerEmail()).toBe('');
    expect(isOwnerEmail('dono@exemplo.com')).toBe(false);
    expect(isEmailAuthorized('dono@exemplo.com')).toBe(false);

    const token = signAuthToken({ userId: '1', email: 'dono@exemplo.com' });
    const req = { headers: { authorization: `Bearer ${token}` } } as IncomingMessage;
    expect(authenticateToken(req)).toBeNull();
  });

  it('no modo SINGLE_OWNER_ONLY=true autoriza apenas OWNER_EMAIL (ignorando caixa e espaços)', () => {
    process.env.SINGLE_OWNER_ONLY = 'true';
    process.env.OWNER_EMAIL = '  Dono@Exemplo.com ';
    expect(getOwnerEmail()).toBe('dono@exemplo.com');
    expect(isOwnerEmail('dono@exemplo.com')).toBe(true);
    expect(isOwnerEmail('DONO@EXEMPLO.COM')).toBe(true);
    expect(isOwnerEmail('outro@exemplo.com')).toBe(false);

    const ownerToken = signAuthToken({ userId: 'owner-1', email: 'dono@exemplo.com' });
    const otherToken = signAuthToken({ userId: 'other-2', email: 'invasor@exemplo.com' });

    expect(authenticateToken({ headers: { authorization: `Bearer ${ownerToken}` } } as IncomingMessage)?.email).toBe(
      'dono@exemplo.com'
    );
    expect(authenticateToken({ headers: { authorization: `Bearer ${otherToken}` } } as IncomingMessage)).toBeNull();
  });

  it('exige esquema Bearer estrito e algoritmo HS256', () => {
    const validToken = signAuthToken({ userId: 'owner-1', email: 'dono@exemplo.com', tokenVersion: 2 });

    expect(authenticateToken({ headers: { authorization: `Basic ${validToken}` } } as IncomingMessage)).toBeNull();
    expect(authenticateToken({ headers: { authorization: validToken } } as IncomingMessage)).toBeNull();
    expect(authenticateToken({ headers: { authorization: `Bearer ${validToken}` } } as IncomingMessage)?.tokenVersion).toBe(2);

    const hs512Token = jwt.sign({ userId: 'owner-1', email: 'dono@exemplo.com' }, getJwtSecret(), { algorithm: 'HS512' });
    expect(authenticateToken({ headers: { authorization: `Bearer ${hs512Token}` } } as IncomingMessage)).toBeNull();
  });

  it('gera/verifica hash HMAC-SHA256 de OTP e valida tokenVersion', () => {
    const hash = hashResetCode('123456');
    expect(hash).not.toBe('123456');
    expect(verifyResetCode('123456', hash)).toBe(true);
    expect(verifyResetCode(' 123456 ', hash)).toBe(true);
    expect(verifyResetCode('654321', hash)).toBe(false);
    expect(verifyResetCode('123456', '')).toBe(false);

    expect(isTokenVersionValid({ userId: '1', email: 'a@b.com', tokenVersion: 3 }, 3)).toBe(true);
    expect(isTokenVersionValid({ userId: '1', email: 'a@b.com', tokenVersion: 2 }, 3)).toBe(false);
    expect(isTokenVersionValid({ userId: '1', email: 'a@b.com' }, 0)).toBe(true);
    expect(isTokenVersionValid({ userId: '1', email: 'a@b.com' }, 1)).toBe(false);
  });
});
