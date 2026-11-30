import { getSafeExternalUrl, isSafeRasterDataImage } from './safeLinks';

export interface PresetAvatar {
  id: string;
  label: string;
  shortLabel: string;
  svg: string;
}

const encodeSvg = (svg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;

export const PRESET_AVATARS: PresetAvatar[] = [
  {
    id: 'preset:avatar-ocean',
    label: 'Ocean Teal',
    shortLabel: 'Ocean',
    svg: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0f4c5c"/>
            <stop offset="55%" stop-color="#157a8a"/>
            <stop offset="100%" stop-color="#2bb3b1"/>
          </linearGradient>
          <radialGradient id="glow" cx="25%" cy="20%" r="65%">
            <stop offset="0%" stop-color="#99f6e4" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#99f6e4" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg)"/>
        <rect width="120" height="120" fill="url(#glow)"/>
        <circle cx="60" cy="60" r="34" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>
        <path d="M60 28 L71 53 L92 60 L71 67 L60 92 L49 67 L28 60 L49 53 Z" fill="#ffffff" fill-opacity="0.95"/>
        <circle cx="60" cy="60" r="8" fill="#157a8a"/>
        <circle cx="88" cy="30" r="4" fill="#99f6e4" fill-opacity="0.85"/>
      </svg>
    `),
  },
  {
    id: 'preset:avatar-finance',
    label: 'Finanças & Investimentos',
    shortLabel: 'Finanças',
    svg: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#065f46"/>
            <stop offset="60%" stop-color="#059669"/>
            <stop offset="100%" stop-color="#34d399"/>
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg)"/>
        <circle cx="96" cy="24" r="38" fill="#a7f3d0" fill-opacity="0.16"/>
        <rect x="26" y="66" width="14" height="26" rx="5" fill="#ffffff" fill-opacity="0.65"/>
        <rect x="46" y="54" width="14" height="38" rx="5" fill="#ffffff" fill-opacity="0.82"/>
        <rect x="66" y="40" width="14" height="52" rx="5" fill="#ffffff" fill-opacity="0.96"/>
        <path d="M27 52 L50 38 L66 44 L90 25" fill="none" stroke="#d1fae5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M78 24 L91 24 L91 37" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `),
  },
  {
    id: 'preset:avatar-tech',
    label: 'Perfil Executivo',
    shortLabel: 'Executivo',
    svg: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#312e81"/>
            <stop offset="55%" stop-color="#4f46e5"/>
            <stop offset="100%" stop-color="#6366f1"/>
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg)"/>
        <circle cx="60" cy="40" r="46" fill="#a5b4fc" fill-opacity="0.14"/>
        <circle cx="60" cy="43" r="17" fill="#ffffff" fill-opacity="0.96"/>
        <path d="M26 102 C28 76, 42 67, 60 67 C78 67, 92 76, 94 102 Z" fill="#ffffff" fill-opacity="0.95"/>
        <path d="M51 67 L60 81 L69 67 Z" fill="#4f46e5"/>
        <path d="M57 78 L63 78 L65 96 L60 101 L55 96 Z" fill="#312e81"/>
        <circle cx="60" cy="43" r="17" fill="none" stroke="#e0e7ff" stroke-opacity="0.5" stroke-width="2"/>
      </svg>
    `),
  },
  {
    id: 'preset:avatar-gold',
    label: 'VIP Gold',
    shortLabel: 'VIP Gold',
    svg: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#92400e"/>
            <stop offset="50%" stop-color="#d97706"/>
            <stop offset="100%" stop-color="#fbbf24"/>
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg)"/>
        <circle cx="28" cy="24" r="40" fill="#fef3c7" fill-opacity="0.18"/>
        <path d="M26 76 L34 42 L51 56 L60 34 L69 56 L86 42 L94 76 Z" fill="#ffffff" fill-opacity="0.96" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
        <rect x="28" y="82" width="64" height="9" rx="4.5" fill="#fef3c7" fill-opacity="0.95"/>
        <circle cx="60" cy="30" r="4" fill="#fef3c7"/>
        <circle cx="33" cy="38" r="3.5" fill="#fef3c7"/>
        <circle cx="87" cy="38" r="3.5" fill="#fef3c7"/>
      </svg>
    `),
  },
  {
    id: 'preset:avatar-creative',
    label: 'Criativo & Design',
    shortLabel: 'Criativo',
    svg: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#7c3aed"/>
            <stop offset="52%" stop-color="#c026d3"/>
            <stop offset="100%" stop-color="#f43f5e"/>
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg)"/>
        <circle cx="46" cy="52" r="24" fill="#ffffff" fill-opacity="0.28"/>
        <circle cx="72" cy="64" r="26" fill="#ffffff" fill-opacity="0.22"/>
        <path d="M60 26 L68 48 L90 56 L68 64 L60 86 L52 64 L30 56 L52 48 Z" fill="#ffffff" fill-opacity="0.96"/>
        <path d="M84 26 L87 34 L95 37 L87 40 L84 48 L81 40 L73 37 L81 34 Z" fill="#fde68a"/>
        <circle cx="36" cy="84" r="5" fill="#fbcfe8"/>
      </svg>
    `),
  },
  {
    id: 'preset:avatar-cyan',
    label: 'Tech & Código',
    shortLabel: 'Tech',
    svg: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0369a1"/>
            <stop offset="55%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#22d3ee"/>
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg)"/>
        <rect x="20" y="20" width="80" height="80" rx="22" fill="#ffffff" fill-opacity="0.12" stroke="#ffffff" stroke-opacity="0.24" stroke-width="2"/>
        <path d="M46 44 L31 60 L46 76" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M74 44 L89 60 L74 76" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M65 39 L55 81" fill="none" stroke="#bae6fd" stroke-width="6" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'preset:avatar-dark',
    label: 'Noite Estrelada',
    shortLabel: 'Noite',
    svg: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0f172a"/>
            <stop offset="55%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#134e4a"/>
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg)"/>
        <circle cx="60" cy="60" r="38" fill="none" stroke="#5eead4" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="5 5"/>
        <path d="M72 34 A26 26 0 1 0 86 74 A20 20 0 1 1 72 34 Z" fill="#f8fafc"/>
        <circle cx="84" cy="36" r="3.5" fill="#5eead4"/>
        <circle cx="92" cy="52" r="2.2" fill="#a5f3fc"/>
        <circle cx="34" cy="34" r="2" fill="#e2e8f0" fill-opacity="0.75"/>
      </svg>
    `),
  },
  {
    id: 'preset:avatar-emerald',
    label: 'Horizonte Minimal',
    shortLabel: 'Minimal',
    svg: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#1e3a5f"/>
            <stop offset="55%" stop-color="#2c6e7f"/>
            <stop offset="100%" stop-color="#64b6ac"/>
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#bg)"/>
        <circle cx="78" cy="36" r="13" fill="#fde68a" fill-opacity="0.92"/>
        <path d="M12 96 L48 48 L74 80 L88 64 L112 96 Z" fill="#ffffff" fill-opacity="0.92"/>
        <path d="M48 48 L60 66 L48 61 L39 66 Z" fill="#ccfbf1"/>
        <rect x="0" y="94" width="120" height="26" fill="#0f3443" fill-opacity="0.35"/>
      </svg>
    `),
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
