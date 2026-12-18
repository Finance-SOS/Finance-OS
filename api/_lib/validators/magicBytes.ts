export type AllowedRasterImageMime =
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'image/gif'
  | 'image/avif';

const DATA_IMAGE_HEADER_RE = /^data:(image\/(?:png|jpe?g|webp|gif|avif));base64,([A-Za-z0-9+/=\s]+)$/i;
const DANGEROUS_TEXT_PREFIX_RE = /<(?:svg|script|html|iframe|object|embed)|\<\?php/i;

function normalizeMime(raw: string): AllowedRasterImageMime | null {
  const lower = raw.toLowerCase();
  if (lower === 'image/jpg' || lower === 'image/jpeg') return 'image/jpeg';
  if (
    lower === 'image/png' ||
    lower === 'image/webp' ||
    lower === 'image/gif' ||
    lower === 'image/avif'
  ) {
    return lower;
  }
  return null;
}

/**
 * Detecta o formato real da imagem raster através dos magic bytes (assinatura binária do cabeçalho),
 * nunca confiando apenas na extensão ou no Content-Type/MIME declarado pelo cliente.
 */
export function detectImageMimeFromBytes(bytes: Uint8Array): AllowedRasterImageMime | null {
  if (!bytes || bytes.length < 3) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // GIF: "GIF87a" ou "GIF89a"
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return 'image/gif';
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  // AVIF / ISO BMFF: bytes[4..7] === "ftyp" + major brand avif / avis / mif1 / msf1
  if (
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1' || brand === 'msf1') {
      return 'image/avif';
    }
  }

  return null;
}

/**
 * Valida uma imagem em Data URL (`data:image/...;base64,...`) verificando:
 * 1. MIME declarado na allowlist raster (bloqueia SVG/HTML/executáveis)
 * 2. Tamanho máximo real decodificado
 * 3. Magic bytes reais do conteúdo binário correspondendo ao MIME declarado
 * 4. Ausência de payloads textuais maliciosos (`<svg`, `<script`, `<?php`) no cabeçalho
 */
export function validateRasterDataImageUrl(
  dataUrl: string,
  maxBytes = 2 * 1024 * 1024
): { valid: boolean; mime?: AllowedRasterImageMime; error?: string } {
  const match = DATA_IMAGE_HEADER_RE.exec(dataUrl.trim());
  if (!match) {
    return {
      valid: false,
      error: 'Formato de imagem inválido. Use PNG, JPG, WEBP, GIF ou AVIF.',
    };
  }

  const declaredMime = normalizeMime(match[1]);
  if (!declaredMime) {
    return {
      valid: false,
      error: 'Tipo de imagem não permitido.',
    };
  }

  const cleanBase64 = match[2].replace(/\s+/g, '');
  if (!cleanBase64 || cleanBase64.length < 4) {
    return {
      valid: false,
      error: 'Conteúdo da imagem está vazio ou corrompido.',
    };
  }

  const padding = cleanBase64.endsWith('==') ? 2 : cleanBase64.endsWith('=') ? 1 : 0;
  const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4) - padding;
  if (estimatedBytes <= 0 || estimatedBytes > maxBytes) {
    return {
      valid: false,
      error: 'A imagem excede o tamanho máximo permitido (2MB).',
    };
  }

  // Decodifica os primeiros 96 caracteres base64 (~72 bytes) para validar assinatura binária e bloquear spoofing
  const headerSliceLen = Math.min(cleanBase64.length, 96);
  const alignedLen = headerSliceLen - (headerSliceLen % 4);
  if (alignedLen < 4) {
    return { valid: false, error: 'Assinatura binária da imagem inválida.' };
  }

  const headerBytes = Buffer.from(cleanBase64.slice(0, alignedLen), 'base64');
  const headerAscii = headerBytes.toString('latin1');
  if (DANGEROUS_TEXT_PREFIX_RE.test(headerAscii)) {
    return {
      valid: false,
      error: 'Conteúdo malicioso detectado no cabeçalho da imagem.',
    };
  }

  const detectedMime = detectImageMimeFromBytes(headerBytes);
  if (!detectedMime || detectedMime !== declaredMime) {
    return {
      valid: false,
      error: 'O conteúdo binário do arquivo não corresponde ao tipo de imagem declarado.',
    };
  }

  return { valid: true, mime: detectedMime };
}
