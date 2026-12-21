import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import {
  getConfiguredGoogleClientIds,
  verifyGoogleIdToken,
  type GoogleJwk,
} from '../googleAuth.js';

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
});

const exportedJwk = {
  ...(publicKey.export({ format: 'jwk' }) as Record<string, unknown>),
  kty: 'RSA',
  kid: 'test-google-kid-1',
  alg: 'RS256',
  use: 'sig',
} as GoogleJwk;

const TEST_CLIENT_ID = '1234567890-testclient.apps.googleusercontent.com';

const mockJwksFetcher = async () => ({ keys: [exportedJwk], ttlMs: 60_000 });

function signMockGoogleToken(
  overrides: Record<string, unknown> = {},
  headerOverrides: Record<string, unknown> = {}
): string {
  return jwt.sign(
    {
      iss: 'https://accounts.google.com',
      aud: TEST_CLIENT_ID,
      sub: 'google-user-12345',
      email: 'Rafael.Test@Example.com',
      email_verified: true,
      name: 'Rafael Test',
      picture: 'https://lh3.googleusercontent.com/a/avatar-test',
      ...overrides,
    },
    privateKey,
    {
      algorithm: 'RS256',
      expiresIn: '5m',
      keyid: (headerOverrides.kid as string) || 'test-google-kid-1',
    }
  );
}

describe('Google Identity Services ID Token verification', () => {
  it('verifies a valid RS256 Google ID token and normalizes profile data', async () => {
    const token = signMockGoogleToken();
    const profile = await verifyGoogleIdToken(token, {
      allowedClientIds: [TEST_CLIENT_ID],
      jwksFetcher: mockJwksFetcher,
    });

    expect(profile).toEqual({
      googleId: 'google-user-12345',
      email: 'rafael.test@example.com',
      emailVerified: true,
      name: 'Rafael Test',
      picture: 'https://lh3.googleusercontent.com/a/avatar-test',
    });
  });

  it('rejects tokens with mismatched audience (client ID)', async () => {
    const token = signMockGoogleToken({ aud: 'other-app.apps.googleusercontent.com' });
    await expect(
      verifyGoogleIdToken(token, {
        allowedClientIds: [TEST_CLIENT_ID],
        jwksFetcher: mockJwksFetcher,
      })
    ).rejects.toThrow(/inválida ou expirada/i);
  });

  it('rejects tokens with unverified email to prevent account takeover', async () => {
    const token = signMockGoogleToken({ email_verified: false });
    await expect(
      verifyGoogleIdToken(token, {
        allowedClientIds: [TEST_CLIENT_ID],
        jwksFetcher: mockJwksFetcher,
      })
    ).rejects.toThrow(/verificado/i);
  });

  it('rejects tokens with invalid issuer or unknown kid', async () => {
    const badIss = signMockGoogleToken({ iss: 'https://evil.example.com' });
    await expect(
      verifyGoogleIdToken(badIss, {
        allowedClientIds: [TEST_CLIENT_ID],
        jwksFetcher: mockJwksFetcher,
      })
    ).rejects.toThrow(/inválida ou expirada/i);

    const badKid = signMockGoogleToken({}, { kid: 'unknown-kid' });
    await expect(
      verifyGoogleIdToken(badKid, {
        allowedClientIds: [TEST_CLIENT_ID],
        jwksFetcher: mockJwksFetcher,
      })
    ).rejects.toThrow(/não reconhecida/i);
  });

  it('strips non-https picture URLs safely', async () => {
    const token = signMockGoogleToken({ picture: 'javascript:alert(1)' });
    const profile = await verifyGoogleIdToken(token, {
      allowedClientIds: [TEST_CLIENT_ID],
      jwksFetcher: mockJwksFetcher,
    });
    expect(profile.picture).toBeUndefined();
  });

  it('parses multiple comma-separated client IDs from environment variables', () => {
    const prevGoogle = process.env.GOOGLE_CLIENT_ID;
    const prevVite = process.env.VITE_GOOGLE_CLIENT_ID;
    try {
      process.env.GOOGLE_CLIENT_ID = 'client-web, client-android';
      process.env.VITE_GOOGLE_CLIENT_ID = 'client-web';
      expect(getConfiguredGoogleClientIds()).toEqual(['client-web', 'client-android']);
    } finally {
      if (prevGoogle === undefined) delete process.env.GOOGLE_CLIENT_ID;
      else process.env.GOOGLE_CLIENT_ID = prevGoogle;
      if (prevVite === undefined) delete process.env.VITE_GOOGLE_CLIENT_ID;
      else process.env.VITE_GOOGLE_CLIENT_ID = prevVite;
    }
  });
});
