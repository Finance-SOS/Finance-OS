import { getSafeExternalUrl, isSafeRasterDataImage } from './safeLinks';

export interface PresetAvatar {
  id: string;
  label: string;
  svg: string;
}

export const PRESET_AVATARS: PresetAvatar[] = [
  {
    id: 'preset:avatar-tech',
    label: 'Executivo Tech',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%236366f1"/><stop offset="100%" stop-color="%234338ca"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g1)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><circle cx="50" cy="38" r="8" fill="%236366f1"/><rect x="44" y="58" width="12" height="24" rx="3" fill="%234338ca"/></svg>`,
  },
  {
    id: 'preset:avatar-finance',
    label: 'Finanças & Invest',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%2310b981"/><stop offset="100%" stop-color="%23047857"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g2)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><path d="M42 36 L47 41 L58 30" stroke="%2310b981" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`,
  },
  {
    id: 'preset:avatar-creative',
    label: 'Criativo & Design',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g3" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23ec4899"/><stop offset="100%" stop-color="%238b5cf6"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g3)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><circle cx="50" cy="38" r="7" fill="%23ec4899"/></svg>`,
  },
  {
    id: 'preset:avatar-gold',
    label: 'VIP Gold',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g4" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23f59e0b"/><stop offset="100%" stop-color="%23b45309"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g4)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><polygon points="50,28 53,35 60,36 55,41 57,48 50,44 43,48 45,41 40,36 47,35" fill="%23f59e0b"/></svg>`,
  },
  {
    id: 'preset:avatar-cyan',
    label: 'Tech Neón',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g5" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%2306b6d4"/><stop offset="100%" stop-color="%230284c7"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g5)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><rect x="42" y="34" width="16" height="8" rx="2" fill="%230284c7"/></svg>`,
  },
  {
    id: 'preset:avatar-dark',
    label: 'Noite Profunda',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g6" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23334155"/><stop offset="100%" stop-color="%230f172a"/></linearGradient></defs><rect width="100" height="100" rx="30" fill="url(%23g6)"/><circle cx="50" cy="38" r="18" fill="%23ffffff" fill-opacity="0.95"/><path d="M22 86 C24 64, 40 58, 50 58 C60 58, 76 64, 78 86 Z" fill="%23ffffff" fill-opacity="0.95"/><circle cx="50" cy="38" r="6" fill="%2338bdf8"/></svg>`,
  },
];

const PRESET_BY_ID = new Map(PRESET_AVATARS.map((p) => [p.id, p]));
const PRESET_BY_SVG = new Map(PRESET_AVATARS.map((p) => [p.svg, p]));

/**
 * Normaliza o valor do avatar antes de enviar para o servidor:
 * converte SVGs legados de presets para seu ID seguro (`preset:...`).
 */
export function normalizeAvatarForStorage(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (PRESET_BY_ID.has(trimmed)) return trimmed;
  const legacyPreset = PRESET_BY_SVG.get(trimmed);
  if (legacyPreset) return legacyPreset.id;
  if (isSafeRasterDataImage(trimmed)) return trimmed;
  const safeUrl = getSafeExternalUrl(trimmed);
  return safeUrl || '';
}

/**
 * Resolve o valor salvo (preset ID, data URL raster ou URL https) para um `src` seguro de `<img>`.
 */
export function resolveAvatarSrc(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const byId = PRESET_BY_ID.get(trimmed);
  if (byId) return byId.svg;

  const bySvg = PRESET_BY_SVG.get(trimmed);
  if (bySvg) return bySvg.svg;

  if (isSafeRasterDataImage(trimmed)) return trimmed;
  return getSafeExternalUrl(trimmed);
}
