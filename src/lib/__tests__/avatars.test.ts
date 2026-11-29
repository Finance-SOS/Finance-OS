import { describe, it, expect } from 'vitest';
import { PRESET_AVATARS, normalizeAvatarForStorage, resolveAvatarSrc } from '../avatars';

describe('avatars helpers', () => {
  it('converte SVGs legados de presets para o identificador seguro preset:*', () => {
    const first = PRESET_AVATARS[0];
    expect(normalizeAvatarForStorage(first.svg)).toBe(first.id);
    expect(normalizeAvatarForStorage(first.id)).toBe(first.id);
    expect(resolveAvatarSrc(first.id)).toBe(first.svg);
    expect(resolveAvatarSrc(first.svg)).toBe(first.svg);
  });

  it('aceita imagens raster base64 e URLs https e bloqueia XSS/SVG arbitrário', () => {
    const png = 'data:image/png;base64,iVBORw0KGgo=';
    const httpsUrl = 'https://cdn.exemplo.com/avatar.jpg';

    expect(normalizeAvatarForStorage(png)).toBe(png);
    expect(normalizeAvatarForStorage(httpsUrl)).toBe(httpsUrl);
    expect(resolveAvatarSrc(png)).toBe(png);
    expect(resolveAvatarSrc(httpsUrl)).toBe(httpsUrl);

    expect(normalizeAvatarForStorage('javascript:alert(1)')).toBe('');
    expect(normalizeAvatarForStorage('data:image/svg+xml;utf8,<svg onload="alert(1)"/>')).toBe('');
    expect(resolveAvatarSrc('javascript:alert(1)')).toBeNull();
    expect(resolveAvatarSrc('data:image/svg+xml;base64,PHN2Zz4=')).toBeNull();
    expect(resolveAvatarSrc('preset:inexistente')).toBeNull();
  });
});
