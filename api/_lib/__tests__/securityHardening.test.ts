import type { IncomingMessage } from 'http';
import { describe, it, expect, afterEach } from 'vitest';
import {
  AUTH_COOKIE_NAME,
  COOKIE_SESSION_MARKER,
  authenticateToken,
  buildAuthCookieHeader,
  buildClearAuthCookieHeader,
  isCsrfSafeForCookieRequest,
  parseCookies,
  signAuthToken,
} from '../auth';
import {
  detectImageMimeFromBytes,
  sanitizeProfilePayload,
  validateAttachment,
  validateRasterDataImageUrl,
} from '../validators';
import { parseSafeDeepLink } from '../../../src/lib/nativeAndroid';

function makeReq(overrides: {
  method?: string;
  headers?: Record<string, string>;
}): IncomingMessage {
  return {
    method: overrides.method || 'GET',
    headers: overrides.headers || {},
  } as unknown as IncomingMessage;
}

describe('Security Hardening (Vibe Security Guide Checklist)', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalVercel = process.env.VERCEL;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    process.env.VERCEL = originalVercel;
  });

  describe('Upload Magic Bytes Validation', () => {
    const validPng = `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]).toString('base64')}`;
    const validJpeg = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]).toString('base64')}`;
    const validGif = `data:image/gif;base64,${Buffer.from('GIF89a\x01\x00\x01\x00', 'latin1').toString('base64')}`;
    const validWebp = `data:image/webp;base64,${Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 ', 'latin1').toString('base64')}`;

    it('accepts genuine raster images whose magic bytes match the declared MIME type', () => {
      expect(validateRasterDataImageUrl(validPng).valid).toBe(true);
      expect(validateRasterDataImageUrl(validJpeg).valid).toBe(true);
      expect(validateRasterDataImageUrl(validGif).valid).toBe(true);
      expect(validateRasterDataImageUrl(validWebp).valid).toBe(true);
      expect(validateAttachment(validPng).invalid).toBeUndefined();
      expect(sanitizeProfilePayload({ avatar: validJpeg }).error).toBeUndefined();
    });

    it('rejects HTML/JS/PHP/SVG payloads spoofed with an image/png data URL header', () => {
      const fakeScriptPng = `data:image/png;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}`;
      const fakePhpJpeg = `data:image/jpeg;base64,${Buffer.from('<?php system($_GET["c"]); ?>').toString('base64')}`;
      const fakeSvgPng = `data:image/png;base64,${Buffer.from('<svg onload="alert(1)"></svg>').toString('base64')}`;

      expect(validateRasterDataImageUrl(fakeScriptPng).valid).toBe(false);
      expect(validateRasterDataImageUrl(fakePhpJpeg).valid).toBe(false);
      expect(validateRasterDataImageUrl(fakeSvgPng).valid).toBe(false);

      expect(validateAttachment(fakeScriptPng).invalid).toBeDefined();
      expect(sanitizeProfilePayload({ avatar: fakeSvgPng }).error).toBeDefined();
    });

    it('rejects MIME/signature mismatch (JPEG bytes declared as image/png)', () => {
      const mismatched = `data:image/png;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]).toString('base64')}`;
      expect(validateRasterDataImageUrl(mismatched).valid).toBe(false);
      expect(detectImageMimeFromBytes(new Uint8Array([0x00, 0x01, 0x02]))).toBeNull();
    });
  });

  describe('HttpOnly Cookie Session & CSRF Origin Guard', () => {
    it('builds HttpOnly + SameSite=Lax + Secure (in production) Set-Cookie headers', () => {
      process.env.NODE_ENV = 'production';
      const setHeader = buildAuthCookieHeader('jwt.token.here', 3600);
      expect(setHeader).toContain(`${AUTH_COOKIE_NAME}=`);
      expect(setHeader).toContain('HttpOnly');
      expect(setHeader).toContain('SameSite=Lax');
      expect(setHeader).toContain('Secure');
      expect(setHeader).toContain('Max-Age=3600');

      const clearHeader = buildClearAuthCookieHeader();
      expect(clearHeader).toContain('Max-Age=0');
      expect(clearHeader).toContain('HttpOnly');
      expect(clearHeader).toContain('Secure');
    });

    it('authenticates valid JWT from HttpOnly cookie and ignores placeholder Bearer marker', () => {
      const jwt = signAuthToken({ userId: '66f1234567890abcdef12345', email: 'user@example.com' });
      const req = makeReq({
        method: 'GET',
        headers: {
          authorization: `Bearer ${COOKIE_SESSION_MARKER}`,
          cookie: `other=1; ${AUTH_COOKIE_NAME}=${encodeURIComponent(jwt)}`,
        },
      });

      const payload = authenticateToken(req);
      expect(payload?.userId).toBe('66f1234567890abcdef12345');
      expect(parseCookies(`a=1; ${AUTH_COOKIE_NAME}=abc`)).toEqual({
        a: '1',
        [AUTH_COOKIE_NAME]: 'abc',
      });
    });

    it('blocks cross-site state-changing cookie requests (CSRF) while allowing same-origin requests', () => {
      const jwt = signAuthToken({ userId: '66f1234567890abcdef12345', email: 'user@example.com' });

      const crossSitePost = makeReq({
        method: 'POST',
        headers: {
          host: 'www.osfinance.com.br',
          origin: 'https://evil-attacker.example',
          'sec-fetch-site': 'cross-site',
          cookie: `${AUTH_COOKIE_NAME}=${encodeURIComponent(jwt)}`,
        },
      });
      expect(isCsrfSafeForCookieRequest(crossSitePost)).toBe(false);
      expect(authenticateToken(crossSitePost)).toBeNull();

      const sameOriginPost = makeReq({
        method: 'POST',
        headers: {
          host: 'www.osfinance.com.br',
          origin: 'https://www.osfinance.com.br',
          'sec-fetch-site': 'same-origin',
          cookie: `${AUTH_COOKIE_NAME}=${encodeURIComponent(jwt)}`,
        },
      });
      expect(isCsrfSafeForCookieRequest(sameOriginPost)).toBe(true);
      expect(authenticateToken(sameOriginPost)?.userId).toBe('66f1234567890abcdef12345');
    });
  });

  describe('Android Deep Link Allowlist Validation', () => {
    it('maps only whitelisted HTTPS routes on official domain to navigation targets', () => {
      expect(parseSafeDeepLink('https://www.osfinance.com.br/faturas')).toEqual({
        kind: 'tab',
        tab: 'transactions',
      });
      expect(parseSafeDeepLink('https://osfinance.com.br/privacidade')).toEqual({
        kind: 'public',
        page: 'privacidade',
      });
      expect(parseSafeDeepLink('http://www.osfinance.com.br/faturas')).toBeNull();
      expect(parseSafeDeepLink('https://evil.example/faturas')).toBeNull();
      expect(parseSafeDeepLink('https://www.osfinance.com.br/api/auth/account?delete=1')).toBeNull();
      expect(parseSafeDeepLink('javascript:alert(1)')).toBeNull();
    });
  });
});
