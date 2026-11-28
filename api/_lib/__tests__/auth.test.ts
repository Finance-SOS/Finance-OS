import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import jwt from 'jsonwebtoken';
import type { IncomingMessage } from 'http';
import { getOwnerEmail, isOwnerEmail, authenticateToken, getJwtSecret } from '../auth';

describe('Single-owner access control (OWNER_EMAIL)', () => {
  const originalOwner = process.env.OWNER_EMAIL;
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test_secret_for_unit_tests_only';
  });

  afterEach(() => {
    if (originalOwner === undefined) {
      delete process.env.OWNER_EMAIL;
    } else {
      process.env.OWNER_EMAIL = originalOwner;
    }
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  });

  it('bloqueia acesso (fail-closed) quando OWNER_EMAIL não está configurado', () => {
    delete process.env.OWNER_EMAIL;
    expect(getOwnerEmail()).toBe('');
    expect(isOwnerEmail('dono@exemplo.com')).toBe(false);

    const token = jwt.sign({ userId: '1', email: 'dono@exemplo.com' }, getJwtSecret());
    const req = { headers: { authorization: `Bearer ${token}` } } as IncomingMessage;
    expect(authenticateToken(req)).toBeNull();
  });

  it('autoriza apenas o e-mail exato do proprietário (ignorando caixa e espaços)', () => {
    process.env.OWNER_EMAIL = '  Dono@Exemplo.com ';
    expect(getOwnerEmail()).toBe('dono@exemplo.com');
    expect(isOwnerEmail('dono@exemplo.com')).toBe(true);
    expect(isOwnerEmail('DONO@EXEMPLO.COM')).toBe(true);
    expect(isOwnerEmail('outro@exemplo.com')).toBe(false);
    expect(isOwnerEmail('')).toBe(false);
    expect(isOwnerEmail(null)).toBe(false);
  });

  it('aceita JWT válido do proprietário e rejeita JWT assinado de qualquer outro e-mail', () => {
    process.env.OWNER_EMAIL = 'dono@exemplo.com';

    const ownerToken = jwt.sign({ userId: 'owner-1', email: 'dono@exemplo.com' }, getJwtSecret());
    const otherToken = jwt.sign({ userId: 'other-2', email: 'invasor@exemplo.com' }, getJwtSecret());

    const ownerReq = { headers: { authorization: `Bearer ${ownerToken}` } } as IncomingMessage;
    const otherReq = { headers: { authorization: `Bearer ${otherToken}` } } as IncomingMessage;

    const ownerPayload = authenticateToken(ownerReq);
    expect(ownerPayload?.email).toBe('dono@exemplo.com');
    expect(authenticateToken(otherReq)).toBeNull();
  });
});
