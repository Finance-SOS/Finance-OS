import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { describe, it, expect, vi } from 'vitest';
import { stripMongoOperators } from '../db.js';
import { encryptField, decryptField, parseEncryptionKey } from '../crypto.js';
import { maskEmail, redactSensitive } from '../logger.js';
import { isStrictObjectId, validatePasswordStrength } from '../validators.js';
import { hashResetCode, verifyResetCode, signAuthToken, authenticateToken, getJwtSecret } from '../auth.js';
import { checkServerlessRateLimit, getClientIp, isOriginAllowedForServerless } from '../http.js';
import { registerService } from '../services/auth.js';
import { syncBudgetsService, syncCategoriesService, syncAccountsService } from '../services/settings.js';
import { BudgetModel, CategoryModel, AccountModel } from '../models.js';
import type { IncomingMessage } from 'http';

describe('Security controls (Items 1-10 & 32-36)', () => {
  describe('NoSQL Injection & Prototype Pollution protection', () => {
    it('strips $ operators, dotted keys, and prototype pollution vectors', () => {
      const malicious = JSON.parse(
        '{"email":"user@example.com","$gt":"","a.b":"bad","__proto__":{"polluted":true},"nested":{"$ne":null,"ok":1}}'
      );
      const cleaned = stripMongoOperators(malicious) as Record<string, unknown>;
      expect(cleaned.email).toBe('user@example.com');
      expect('$gt' in cleaned).toBe(false);
      expect('a.b' in cleaned).toBe(false);
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
      expect((cleaned.nested as Record<string, unknown>).ok).toBe(1);
      expect('$ne' in (cleaned.nested as Record<string, unknown>)).toBe(false);
    });

    it('truncates deeply nested JSON payloads to prevent recursion DoS', () => {
      let deep: Record<string, unknown> = { leaf: 'end' };
      for (let i = 0; i < 30; i++) {
        deep = { child: deep };
      }
      expect(() => stripMongoOperators(deep)).not.toThrow();
    });
  });

  describe('Strict ObjectId & Password Strength validation', () => {
    it('accepts only strict 24-hex Mongo ObjectIds', () => {
      expect(isStrictObjectId('507f1f77bcf86cd799439011')).toBe(true);
      expect(isStrictObjectId('12charstring')).toBe(false);
      expect(isStrictObjectId('507f1f77bcf86cd79943901z')).toBe(false);
      expect(isStrictObjectId(123456)).toBe(false);
    });

    it('enforces strong password policy (8-128 chars, letters + numbers)', () => {
      expect(validatePasswordStrength('123456').valid).toBe(false);
      expect(validatePasswordStrength('abcdefgh').valid).toBe(false);
      expect(validatePasswordStrength('12345678').valid).toBe(false);
      expect(validatePasswordStrength('a'.repeat(129) + '1').valid).toBe(false);
      expect(validatePasswordStrength('Financa2026').valid).toBe(true);
    });
  });

  describe('AES-256-GCM field-level encryption at rest', () => {
    const testKeyHex = crypto.randomBytes(32).toString('hex');
    const keyBuf = parseEncryptionKey(testKeyHex);

    it('parses valid 64-char hex and 32-byte base64 keys', () => {
      expect(keyBuf).not.toBeNull();
      expect(keyBuf?.length).toBe(32);
      const b64Key = crypto.randomBytes(32).toString('base64');
      expect(parseEncryptionKey(b64Key)?.length).toBe(32);
    });

    it('encrypts and decrypts fields with random IVs and detects tampering', () => {
      const secret = 'Nota confidencial R$ 45.000,00';
      const c1 = encryptField(secret, keyBuf);
      const c2 = encryptField(secret, keyBuf);

      expect(c1).toMatch(/^enc:v1:/);
      expect(c1).not.toBe(secret);
      expect(c1).not.toBe(c2); // Random IV per encryption
      expect(decryptField(c1, keyBuf)).toBe(secret);

      // Tampering with ciphertext must fail GCM authentication tag
      const tampered = c1!.slice(0, -2) + (c1!.endsWith('AA') ? 'BB' : 'AA');
      expect(decryptField(tampered, keyBuf)).toBe('');

      // Backward compatibility for legacy plaintext
      expect(decryptField('texto legado', keyBuf)).toBe('texto legado');
    });
  });

  describe('Safe logging & PII masking', () => {
    it('masks email addresses while keeping domain readable', () => {
      expect(maskEmail('rafael.silva@gmail.com')).toBe('ra***@gmail.com');
      expect(maskEmail('a@b.co')).toBe('a***@b.co');
      expect(maskEmail('invalid')).toBe('***');
    });

    it('redacts passwords, tokens, bearer headers, and MongoDB URIs', () => {
      const redacted = redactSensitive({
        email: 'user@example.com',
        password: 'SuperSecret123',
        authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.abc.def',
        msg: 'Failed connecting to mongodb+srv://admin:pass123@cluster.mongodb.net/db',
      }) as Record<string, unknown>;

      expect(redacted.email).toBe('us***@example.com');
      expect(redacted.password).toBe('[REDACTED]');
      expect(redacted.authorization).toBe('[REDACTED]');
      expect(String(redacted.msg)).not.toContain('pass123');
      expect(String(redacted.msg)).toContain('[REDACTED]');
    });
  });

  describe('JWT claims, OTP binding & edge IP rate limiting', () => {
    it('binds OTP hash to userId and validates in constant time', () => {
      const hashed = hashResetCode('654321', '507f1f77bcf86cd799439011');
      expect(verifyResetCode('654321', hashed, '507f1f77bcf86cd799439011')).toBe(true);
      expect(verifyResetCode('654321', hashed, '507f1f77bcf86cd799439022')).toBe(false);
      expect(verifyResetCode('000000', hashed, '507f1f77bcf86cd799439011')).toBe(false);
    });

    it('mints and verifies HS256 JWT with issuer/audience claims', () => {
      const token = signAuthToken({
        userId: '507f1f77bcf86cd799439011',
        email: 'tester@example.com',
        tokenVersion: 3,
      });
      const req = {
        headers: { authorization: `Bearer ${token}` },
      } as unknown as IncomingMessage;
      const decoded = authenticateToken(req);
      expect(decoded?.userId).toBe('507f1f77bcf86cd799439011');
      expect(decoded?.tokenVersion).toBe(3);
    });

    it('prefers x-vercel-forwarded-for over spoofable x-forwarded-for and enforces rate limits', () => {
      const req = {
        headers: {
          'x-forwarded-for': '1.2.3.4',
          'x-vercel-forwarded-for': '203.0.113.55',
        },
        socket: { remoteAddress: '127.0.0.1' },
      } as unknown as IncomingMessage;

      expect(getClientIp(req)).toBe('203.0.113.55');

      const bucket = `test-bucket-${Date.now()}`;
      expect(checkServerlessRateLimit(req, bucket, 2, 60_000).allowed).toBe(true);
      expect(checkServerlessRateLimit(req, bucket, 2, 60_000).allowed).toBe(true);
      const blocked = checkServerlessRateLimit(req, bucket, 2, 60_000);
      expect(blocked.allowed).toBe(false);
      expect(blocked.retryAfterSec).toBeGreaterThan(0);
    });

    it('rejects JWT tokens missing required iss/aud claims', () => {
      const legacyToken = jwt.sign(
        { userId: '507f1f77bcf86cd799439011', email: 'tester@example.com', tokenVersion: 0 },
        getJwtSecret(),
        { algorithm: 'HS256', expiresIn: '1h' }
      );
      const req = {
        headers: { authorization: `Bearer ${legacyToken}` },
      } as unknown as IncomingMessage;
      expect(authenticateToken(req)).toBeNull();
    });

    it('normalizes ALLOWED_ORIGINS trailing slashes and ignores malformed FRONTEND_URL', () => {
      const prevFrontend = process.env.FRONTEND_URL;
      const prevAllowed = process.env.ALLOWED_ORIGINS;
      const prevVercel = process.env.VERCEL_URL;
      try {
        process.env.FRONTEND_URL = 'not-a-valid-url';
        process.env.VERCEL_URL = 'finance-os.vercel.app';
        process.env.ALLOWED_ORIGINS = 'https://app.example.com/, https://other.example.com';

        expect(isOriginAllowedForServerless('https://finance-os.vercel.app')).toBe(true);
        expect(isOriginAllowedForServerless('https://app.example.com')).toBe(true);
        expect(isOriginAllowedForServerless('https://evil.example.com')).toBe(false);
      } finally {
        if (prevFrontend === undefined) delete process.env.FRONTEND_URL;
        else process.env.FRONTEND_URL = prevFrontend;
        if (prevAllowed === undefined) delete process.env.ALLOWED_ORIGINS;
        else process.env.ALLOWED_ORIGINS = prevAllowed;
        if (prevVercel === undefined) delete process.env.VERCEL_URL;
        else process.env.VERCEL_URL = prevVercel;
      }
    });

    it('requires explicit acceptedTerms === true in registerService (blocks omitted consent)', async () => {
      const res = await registerService({
        email: 'novo@example.com',
        password: 'Password2026',
        name: 'Novo Usuário',
      });
      expect(res.status).toBe(400);
    });

    it('rejects empty {} body in syncBudgetsService so malformed JSON never wipes budgets', async () => {
      const deleteSpy = vi.spyOn(BudgetModel, 'deleteMany');
      try {
        const res = await syncBudgetsService('507f1f77bcf86cd799439011', {});
        expect(res.status).toBe(400);
        expect(deleteSpy).not.toHaveBeenCalled();
      } finally {
        deleteSpy.mockRestore();
      }
    });

    it('prioritizes categoryId/accountId over Mongo id in syncCategoriesService and syncAccountsService', async () => {
      const catBulk = vi.spyOn(CategoryModel, 'bulkWrite').mockResolvedValue({ upsertedCount: 0, modifiedCount: 1 } as never);
      const catDelete = vi.spyOn(CategoryModel, 'deleteMany').mockResolvedValue({ deletedCount: 0 } as never);
      const catCount = vi.spyOn(CategoryModel, 'countDocuments').mockResolvedValue(1 as never);
      const accBulk = vi.spyOn(AccountModel, 'bulkWrite').mockResolvedValue({ upsertedCount: 0, modifiedCount: 1 } as never);
      const accDelete = vi.spyOn(AccountModel, 'deleteMany').mockResolvedValue({ deletedCount: 0 } as never);
      const accCount = vi.spyOn(AccountModel, 'countDocuments').mockResolvedValue(1 as never);
      try {
        const catRes = await syncCategoriesService('507f1f77bcf86cd799439011', {
          categories: [
            { id: '507f1f77bcf86cd799439099', categoryId: 'alimentacao', label: 'Alimentação', color: '#f97316' },
          ],
        });
        expect(catRes.status).toBe(200);
        expect(catDelete).toHaveBeenCalledWith({
          userId: '507f1f77bcf86cd799439011',
          categoryId: { $nin: ['alimentacao'] },
        });

        const accRes = await syncAccountsService('507f1f77bcf86cd799439011', {
          accounts: [
            { id: '507f1f77bcf86cd799439088', accountId: 'pix', label: 'Pix', color: '#14b8a6' },
          ],
        });
        expect(accRes.status).toBe(200);
        expect(accDelete).toHaveBeenCalledWith({
          userId: '507f1f77bcf86cd799439011',
          accountId: { $nin: ['pix'] },
        });
      } finally {
        catBulk.mockRestore();
        catDelete.mockRestore();
        catCount.mockRestore();
        accBulk.mockRestore();
        accDelete.mockRestore();
        accCount.mockRestore();
      }
    });
  });
});
