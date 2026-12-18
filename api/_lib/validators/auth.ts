import {
  MAX_ATTACHMENT_LEN,
  SAFE_RASTER_DATA_IMAGE_RE,
  sanitizeHttpUrl,
  type SanitizedEntryResult,
} from './primitives.js';
import { validateRasterDataImageUrl } from './magicBytes.js';

const SAFE_PRESET_AVATAR_RE = /^preset:[a-z0-9-]{2,40}$/;
export const MIN_PASSWORD_LEN = 8;
export const MAX_PASSWORD_LEN = 128;

export function validatePasswordStrength(password: unknown): { valid: boolean; error?: string } {
  if (typeof password !== 'string') {
    return { valid: false, error: 'A senha informada é inválida.' };
  }
  if (password.length < MIN_PASSWORD_LEN || password.length > MAX_PASSWORD_LEN) {
    return {
      valid: false,
      error: `A senha deve ter entre ${MIN_PASSWORD_LEN} e ${MAX_PASSWORD_LEN} caracteres.`,
    };
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return {
      valid: false,
      error: 'A senha deve conter pelo menos uma letra e um número.',
    };
  }
  return { valid: true };
}

export function sanitizeProfilePayload(raw: Record<string, unknown>): SanitizedEntryResult {
  const out: Record<string, unknown> = {};

  if (raw.name !== undefined) {
    out.name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 120) : '';
  }
  if (raw.avatar !== undefined) {
    if (typeof raw.avatar !== 'string') {
      out.avatar = '';
    } else if (raw.avatar.length > MAX_ATTACHMENT_LEN) {
      return { error: 'A imagem de perfil excede o tamanho máximo permitido (2MB).' };
    } else {
      const trimmedAvatar = raw.avatar.trim();
      if (trimmedAvatar) {
        if (SAFE_PRESET_AVATAR_RE.test(trimmedAvatar)) {
          out.avatar = trimmedAvatar;
        } else if (SAFE_RASTER_DATA_IMAGE_RE.test(trimmedAvatar)) {
          const check = validateRasterDataImageUrl(trimmedAvatar, MAX_ATTACHMENT_LEN);
          if (!check.valid) {
            return { error: check.error || 'Formato de imagem de perfil inválido.' };
          }
          out.avatar = trimmedAvatar;
        } else {
          const normalizedUrl = sanitizeHttpUrl(trimmedAvatar, 2000);
          if (!normalizedUrl) {
            return { error: 'Formato de imagem de perfil inválido.' };
          }
          out.avatar = normalizedUrl;
        }
      } else {
        out.avatar = '';
      }
    }
  }
  if (raw.phone !== undefined) {
    out.phone = typeof raw.phone === 'string' ? raw.phone.trim().slice(0, 40) : '';
  }
  if (raw.bio !== undefined) {
    out.bio = typeof raw.bio === 'string' ? raw.bio.trim().slice(0, 500) : '';
  }
  if (raw.occupation !== undefined) {
    out.occupation = typeof raw.occupation === 'string' ? raw.occupation.trim().slice(0, 120) : '';
  }

  return { data: out };
}
