export type NamedAccentTheme = 'indigo' | 'emerald' | 'cyan' | 'rose' | 'amber';

export interface AccentPreset {
  id: NamedAccentTheme;
  label: string;
  desc: string;
  color: string;
}

export interface AccentPaletteSwatch {
  hex: string;
  label: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'indigo', label: 'Ocean Teal', desc: 'Padrão Velora · Clean', color: '#156773' },
  { id: 'emerald', label: 'Esmeralda', desc: 'Orgânico & Finanças', color: '#059669' },
  { id: 'cyan', label: 'Azul Petróleo', desc: 'Clássico & Sóbrio', color: '#1f5c7a' },
  { id: 'rose', label: 'Bordô', desc: 'Elegante & Quente', color: '#b82d43' },
  { id: 'amber', label: 'Ocre Dourado', desc: 'Editorial & Quente', color: '#a85b18' },
];

export const ACCENT_PALETTE_SWATCHES: AccentPaletteSwatch[] = [
  { hex: '#2563eb', label: 'Azul Royal' },
  { hex: '#1d4ed8', label: 'Azul Cobalto' },
  { hex: '#0ea5e9', label: 'Azul Céu' },
  { hex: '#0891b2', label: 'Turquesa Profundo' },
  { hex: '#0d9488', label: 'Verde Petróleo' },
  { hex: '#16a34a', label: 'Verde Folha' },
  { hex: '#15803d', label: 'Verde Floresta' },
  { hex: '#65a30d', label: 'Lima Editorial' },
  { hex: '#ca8a04', label: 'Ouro Fosco' },
  { hex: '#ea580c', label: 'Laranja Vibrante' },
  { hex: '#dc2626', label: 'Vermelho Rubi' },
  { hex: '#db2777', label: 'Magenta' },
  { hex: '#c026d3', label: 'Fúcsia' },
  { hex: '#9333ea', label: 'Roxo Ametista' },
  { hex: '#7c3aed', label: 'Violeta' },
  { hex: '#4f46e5', label: 'Índigo Clássico' },
  { hex: '#4338ca', label: 'Safira Escura' },
  { hex: '#334155', label: 'Ardósia Executiva' },
  { hex: '#475569', label: 'Grafite Frio' },
  { hex: '#18181b', label: 'Obsidiana' },
];

const NAMED_ACCENT_COLORS: Record<NamedAccentTheme, string> = {
  indigo: '#156773',
  emerald: '#059669',
  cyan: '#1f5c7a',
  rose: '#b82d43',
  amber: '#a85b18',
};

const HEX_6_RE = /^#[0-9a-f]{6}$/i;

export function isNamedAccentTheme(value: unknown): value is NamedAccentTheme {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(NAMED_ACCENT_COLORS, value);
}

export function isCustomHexAccent(value: unknown): value is string {
  return typeof value === 'string' && HEX_6_RE.test(value.trim());
}

export function normalizeAccentTheme(value: unknown): string {
  if (typeof value !== 'string') return 'indigo';
  const trimmed = value.trim().toLowerCase();
  if (isNamedAccentTheme(trimmed)) return trimmed;
  if (HEX_6_RE.test(trimmed)) return trimmed;
  return 'indigo';
}

export function getAccentHex(accent: string): string {
  const normalized = normalizeAccentTheme(accent);
  if (isNamedAccentTheme(normalized)) {
    return NAMED_ACCENT_COLORS[normalized];
  }
  return normalized;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(baseHex: string, targetHex: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(baseHex);
  const [r2, g2, b2] = hexToRgb(targetHex);
  return rgbToHex(
    r1 + (r2 - r1) * ratio,
    g1 + (g2 - g1) * ratio,
    b1 + (b2 - b1) * ratio
  );
}

export const ACCENT_SCALE_KEYS = [
  '--accent-50',
  '--accent-100',
  '--accent-200',
  '--accent-300',
  '--accent-400',
  '--accent-500',
  '--accent-600',
  '--accent-700',
  '--accent-800',
  '--accent-900',
  '--accent-950',
] as const;

export const HERO_SCALE_KEYS = [
  '--hero-stop-1',
  '--hero-stop-2',
  '--hero-stop-3',
  '--hero-stop-4',
  '--hero-dark-1',
  '--hero-dark-2',
  '--hero-dark-3',
] as const;

/**
 * Gera uma escala completa de 11 tons (`50` a `950`) a partir de qualquer cor hex `#rrggbb`.
 * A cor escolhida é aplicada no tom principal `600` (botões e destaques primários).
 */
export function buildAccentScale(hex: string): Record<(typeof ACCENT_SCALE_KEYS)[number], string> {
  const safeHex = isCustomHexAccent(hex) ? hex.trim().toLowerCase() : '#156773';
  return {
    '--accent-50': mixHex(safeHex, '#ffffff', 0.93),
    '--accent-100': mixHex(safeHex, '#ffffff', 0.85),
    '--accent-200': mixHex(safeHex, '#ffffff', 0.7),
    '--accent-300': mixHex(safeHex, '#ffffff', 0.48),
    '--accent-400': mixHex(safeHex, '#ffffff', 0.26),
    '--accent-500': mixHex(safeHex, '#ffffff', 0.1),
    '--accent-600': safeHex,
    '--accent-700': mixHex(safeHex, '#000000', 0.14),
    '--accent-800': mixHex(safeHex, '#000000', 0.28),
    '--accent-900': mixHex(safeHex, '#000000', 0.44),
    '--accent-950': mixHex(safeHex, '#000000', 0.62),
  };
}

/**
 * Gera os stops do cabeçalho atmosférico (claro e escuro) harmonizados com qualquer cor hex personalizada.
 */
export function buildHeroScale(hex: string): Record<(typeof HERO_SCALE_KEYS)[number], string> {
  const safeHex = isCustomHexAccent(hex) ? hex.trim().toLowerCase() : '#156773';
  return {
    '--hero-stop-1': mixHex(safeHex, '#0a161b', 0.34),
    '--hero-stop-2': mixHex(safeHex, '#14242b', 0.12),
    '--hero-stop-3': mixHex(safeHex, '#d6e3e5', 0.42),
    '--hero-stop-4': mixHex(safeHex, '#eef3f4', 0.76),
    '--hero-dark-1': mixHex(safeHex, '#070f13', 0.72),
    '--hero-dark-2': mixHex(safeHex, '#0b181f', 0.56),
    '--hero-dark-3': mixHex(safeHex, '#0b1317', 0.78),
  };
}

export function applyAccentThemeToRoot(accent: string): string {
  const normalized = normalizeAccentTheme(accent);
  const hex = getAccentHex(normalized);

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (isNamedAccentTheme(normalized)) {
      root.setAttribute('data-accent-theme', normalized);
      ACCENT_SCALE_KEYS.forEach((key) => root.style.removeProperty(key));
      HERO_SCALE_KEYS.forEach((key) => root.style.removeProperty(key));
    } else {
      root.setAttribute('data-accent-theme', 'custom');
      const scale = buildAccentScale(normalized);
      const hero = buildHeroScale(normalized);
      ACCENT_SCALE_KEYS.forEach((key) => root.style.setProperty(key, scale[key]));
      HERO_SCALE_KEYS.forEach((key) => root.style.setProperty(key, hero[key]));
    }

    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', hex);
    }
  }

  return hex;
}
