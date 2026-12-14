import crypto from 'crypto';

/**
 * Criptografia autenticada em repouso (AES-256-GCM) opcional por campo sensível (Item 3).
 *
 * Ativada quando DATA_ENCRYPTION_KEY está definida (64 chars hex ou 32 bytes em base64).
 * Mantém compatibilidade retroativa total: valores legados sem prefixo `enc:v1:` são
 * devolvidos intactos na leitura e criptografados automaticamente na próxima gravação.
 */

const ENC_PREFIX = 'enc:v1:';
const IV_BYTES = 12;
const KEY_BYTES = 32;

let warnedInvalidKey = false;
let cachedEnvKeyRaw: string | undefined;
let cachedEnvKeyBuf: Buffer | null = null;

export function parseEncryptionKey(rawKey?: string): Buffer | null {
  const isEnvLookup = rawKey === undefined;
  const trimmed = (rawKey ?? process.env.DATA_ENCRYPTION_KEY ?? '').trim();

  if (isEnvLookup && trimmed === cachedEnvKeyRaw) {
    return cachedEnvKeyBuf;
  }

  if (!trimmed) {
    if (isEnvLookup) {
      cachedEnvKeyRaw = '';
      cachedEnvKeyBuf = null;
    }
    return null;
  }

  // 64 hex chars = 32 bytes
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    const buf = Buffer.from(trimmed, 'hex');
    if (isEnvLookup) {
      cachedEnvKeyRaw = trimmed;
      cachedEnvKeyBuf = buf;
    }
    return buf;
  }

  // Base64 decoding to 32 bytes
  try {
    const buf = Buffer.from(trimmed, 'base64');
    if (buf.length === KEY_BYTES) {
      if (isEnvLookup) {
        cachedEnvKeyRaw = trimmed;
        cachedEnvKeyBuf = buf;
      }
      return buf;
    }
  } catch {
    // ignore
  }

  if (!warnedInvalidKey) {
    warnedInvalidKey = true;
    console.warn(
      '⚠️ DATA_ENCRYPTION_KEY inválida (esperado 64 caracteres hex ou 32 bytes em base64). Criptografia em camada de aplicação desativada.'
    );
  }
  if (isEnvLookup) {
    cachedEnvKeyRaw = trimmed;
    cachedEnvKeyBuf = null;
  }
  return null;
}

export function isFieldEncryptionEnabled(): boolean {
  return parseEncryptionKey() !== null;
}

export function encryptField(
  plaintext: string | undefined,
  keyOverride?: Buffer | null
): string | undefined {
  if (plaintext === undefined || plaintext === null || plaintext === '') {
    return plaintext;
  }
  if (plaintext.startsWith(ENC_PREFIX)) {
    return plaintext;
  }

  const key = keyOverride !== undefined ? keyOverride : parseEncryptionKey();
  if (!key) return plaintext;

  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${ENC_PREFIX}${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptField(
  value: string | undefined,
  keyOverride?: Buffer | null
): string | undefined {
  if (typeof value !== 'string' || !value.startsWith(ENC_PREFIX)) {
    return value;
  }

  const key = keyOverride !== undefined ? keyOverride : parseEncryptionKey();
  if (!key) return '';

  try {
    const payload = value.slice(ENC_PREFIX.length);
    const parts = payload.split(':');
    if (parts.length !== 3) return '';

    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, 'base64');
    const authTag = Buffer.from(tagB64, 'base64');
    const ciphertext = Buffer.from(dataB64, 'base64');

    if (iv.length !== IV_BYTES || authTag.length !== 16) return '';

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}
