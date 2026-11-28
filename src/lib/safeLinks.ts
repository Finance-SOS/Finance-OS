const SAFE_RASTER_DATA_IMAGE_RE = /^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/=\s]+$/i;
const DANGEROUS_SCHEME_RE = /^\s*(javascript|vbscript|data|file|blob):/i;
const CSV_FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Retorna true apenas para imagens raster em base64 (exclui SVG e HTML que podem executar scripts).
 */
export function isSafeRasterDataImage(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  return SAFE_RASTER_DATA_IMAGE_RE.test(value.trim());
}

/**
 * Valida e normaliza uma URL externa permitindo estritamente protocolos http: ou https:.
 * Retorna null para esquemas perigosos (javascript:, data:, vbscript:, etc.) ou URLs inválidas.
 */
export function getSafeExternalUrl(
  value: unknown,
  options: { autoHttps?: boolean } = {}
): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (DANGEROUS_SCHEME_RE.test(trimmed)) {
    return null;
  }

  const candidate =
    /^https?:\/\//i.test(trimmed)
      ? trimmed
      : options.autoHttps
        ? `https://${trimmed}`
        : null;

  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      // Ainda permite localhost em ambiente local
      if (parsed.hostname !== 'localhost') return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Abre uma imagem base64 em nova aba de forma segura via Blob URL (sem document.write e sem XSS).
 */
export function openSafeImagePreview(dataUrl: string): boolean {
  if (!isSafeRasterDataImage(dataUrl)) return false;

  try {
    const trimmed = dataUrl.trim();
    const commaIdx = trimmed.indexOf(',');
    if (commaIdx === -1) return false;

    const header = trimmed.slice(0, commaIdx);
    const base64 = trimmed.slice(commaIdx + 1).replace(/\s+/g, '');
    const mimeMatch = /^data:(image\/(?:png|jpe?g|webp|gif|avif));base64$/i.exec(header);
    if (!mimeMatch) return false;

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const blob = new Blob([bytes], { type: mimeMatch[1].toLowerCase() });
    const objectUrl = URL.createObjectURL(blob);
    const opened = window.open(objectUrl, '_blank', 'noopener,noreferrer');

    setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 60_000);

    return Boolean(opened);
  } catch {
    return false;
  }
}

/**
 * Escapa uma célula CSV (delimitador ';') protegendo contra quebra de colunas e CSV Formula Injection.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const neutralized = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Gera e dispara download de arquivo CSV com BOM UTF-8, escape seguro e liberação de memória (revokeObjectURL).
 */
export function downloadCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const headerLine = headers.map(escapeCsvCell).join(';');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(';'));
  const csvContent = '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
