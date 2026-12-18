import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  AppPreferences,
  DEFAULT_PREFERENCES,
  triggerThemeTransition,
} from '../../../lib/settings';
import { formatCurrency, getCurrencySymbol } from '../../../lib/utils';
import {
  ACCENT_PRESETS,
  ACCENT_PALETTE_SWATCHES,
  applyAccentThemeToRoot,
  getAccentHex,
  isCustomHexAccent,
  normalizeAccentTheme,
} from '../../../lib/accentPalette';
import {
  getStoredThemeMode,
  setAppThemeMode,
  type ThemeMode,
} from '../../../hooks/useAppTheme';
import {
  Palette,
  Sparkles,
  Globe,
  Eye,
  EyeOff,
  Bell,
  Check,
  Pipette,
  RotateCcw,
  Sun,
  Moon,
  Monitor,
  Wand2,
  Wallet,
  CalendarClock,
} from 'lucide-react';
import type { AutoPostponeOverdueMode } from '../../../lib/settings/types';

interface AparenciaTabProps {
  preferences: AppPreferences;
  updatePreferences: (prefs: Partial<AppPreferences>) => void;
}

const CURRENCY_OPTIONS: Array<{
  id: AppPreferences['currency'];
  label: string;
  symbol: string;
  example: string;
}> = [
  { id: 'BRL', label: 'Real Brasileiro', symbol: 'R$', example: 'R$ 1.500,00' },
  { id: 'USD', label: 'Dólar Americano', symbol: '$', example: '$1,500.00' },
  { id: 'EUR', label: 'Euro Europeu', symbol: '€', example: '1.500,00 €' },
  { id: 'GBP', label: 'Libra Esterlina', symbol: '£', example: '£1,500.00' },
];

const REMINDER_OPTIONS: Array<{ days: number; label: string }> = [
  { days: 0, label: 'Off' },
  { days: 1, label: '1d' },
  { days: 3, label: '3d' },
  { days: 5, label: '5d' },
  { days: 7, label: '7d' },
  { days: 10, label: '10d' },
  { days: 15, label: '15d' },
];

const AUTO_POSTPONE_DAYS_OPTIONS: Array<{ days: number; label: string }> = [
  { days: 1, label: '1 dia' },
  { days: 3, label: '3 dias' },
  { days: 5, label: '5 dias' },
  { days: 7, label: '7 dias' },
  { days: 10, label: '10 dias' },
  { days: 15, label: '15 dias' },
];

const AUTO_POSTPONE_MODES: Array<{
  id: AutoPostponeOverdueMode;
  label: string;
  desc: string;
}> = [
  {
    id: 'off',
    label: 'Desativado',
    desc: 'Você adia manualmente quando quiser',
  },
  {
    id: 'month_turn',
    label: 'Ao virar o mês',
    desc: 'Move contas abertas do mês anterior no dia 1º',
  },
  {
    id: 'after_days',
    label: 'Após dias de atraso',
    desc: 'Move para o próximo mês após X dias vencida',
  },
];

const THEME_MODES: Array<{
  id: ThemeMode;
  label: string;
  desc: string;
  icon: typeof Sun;
}> = [
  { id: 'light', label: 'Claro', desc: 'Superfície clara suave', icon: Sun },
  { id: 'dark', label: 'Escuro', desc: 'Escuro adaptativo', icon: Moon },
  { id: 'system', label: 'Sistema', desc: 'Segue o dispositivo', icon: Monitor },
];

export const AparenciaTab: React.FC<AparenciaTabProps> = ({
  preferences,
  updatePreferences,
}) => {
  const activeAccent = normalizeAccentTheme(preferences.accentTheme);
  const activeHex = getAccentHex(activeAccent);
  const [hexDraft, setHexDraft] = useState(activeHex.toUpperCase());
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredThemeMode());
  const colorPickerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setHexDraft(activeHex.toUpperCase());
  }, [activeHex]);

  useEffect(() => {
    return () => {
      if (colorPickerTimerRef.current) clearTimeout(colorPickerTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const syncThemeMode = (e: Event) => {
      const custom = e as CustomEvent<ThemeMode | undefined>;
      setThemeMode(custom.detail || getStoredThemeMode());
    };
    window.addEventListener('app-theme-mode-change', syncThemeMode);
    return () => window.removeEventListener('app-theme-mode-change', syncThemeMode);
  }, []);

  const applyAccent = (nextAccent: string) => {
    triggerThemeTransition();
    updatePreferences({ accentTheme: nextAccent });
  };

  const handleSelectThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode);
    setAppThemeMode(mode);
  };

  const handleHexInputChange = (raw: string) => {
    const cleaned = raw.startsWith('#') ? raw : `#${raw}`;
    setHexDraft(cleaned.slice(0, 7).toUpperCase());
    if (isCustomHexAccent(cleaned)) {
      applyAccent(cleaned.toLowerCase());
    }
  };

  const handleColorPickerChange = (hex: string) => {
    const normalized = hex.toLowerCase();
    setHexDraft(normalized.toUpperCase());
    // Preview instantâneo via variáveis CSS sem disparar transition global ou re-render em 60fps
    applyAccentThemeToRoot(normalized);
    if (colorPickerTimerRef.current) clearTimeout(colorPickerTimerRef.current);
    colorPickerTimerRef.current = setTimeout(() => {
      updatePreferences({ accentTheme: normalized });
      colorPickerTimerRef.current = null;
    }, 180);
  };

  const hasCustomVisualSettings =
    themeMode !== 'system' ||
    activeAccent !== DEFAULT_PREFERENCES.accentTheme ||
    preferences.currency !== DEFAULT_PREFERENCES.currency ||
    preferences.privacyMode !== DEFAULT_PREFERENCES.privacyMode ||
    preferences.animatedBg !== DEFAULT_PREFERENCES.animatedBg ||
    preferences.reminderDays !== DEFAULT_PREFERENCES.reminderDays ||
    preferences.autoPostponeOverdue !== DEFAULT_PREFERENCES.autoPostponeOverdue ||
    preferences.autoPostponeAfterDays !== DEFAULT_PREFERENCES.autoPostponeAfterDays;

  const handleResetVisualDefaults = () => {
    triggerThemeTransition();
    handleSelectThemeMode('system');
    updatePreferences({
      accentTheme: DEFAULT_PREFERENCES.accentTheme,
      currency: DEFAULT_PREFERENCES.currency,
      privacyMode: DEFAULT_PREFERENCES.privacyMode,
      animatedBg: DEFAULT_PREFERENCES.animatedBg,
      reminderDays: DEFAULT_PREFERENCES.reminderDays,
      autoPostponeOverdue: DEFAULT_PREFERENCES.autoPostponeOverdue,
      autoPostponeAfterDays: DEFAULT_PREFERENCES.autoPostponeAfterDays,
    });
  };

  const activePresetMeta = ACCENT_PRESETS.find((p) => p.id === activeAccent);
  const previewBalance = formatCurrency(4850.9, preferences.currency);
  const previewExpense = formatCurrency(1420.5, preferences.currency);

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Header da Seção */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200/70 dark:border-[#242730]">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Palette className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Aparência & Preferências Visuais
          </h2>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
            Personalize tema, cor de destaque, moeda, privacidade, animações e alertas do aplicativo.
          </p>
        </div>

        {hasCustomVisualSettings && (
          <button
            type="button"
            onClick={handleResetVisualDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-zinc-200/80 dark:hover:bg-[#262a35] text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar padrões</span>
          </button>
        )}
      </div>

      {/* Live Mini-Preview Bento */}
      <div className="rounded-2xl overflow-hidden border border-(--border-hairline) shadow-sm bg-(--surface-canvas)">
        <div className="velora-hero-backdrop p-4 sm:p-5 text-white">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-white text-indigo-800 flex items-center justify-center shadow-xs">
                <Wallet className="w-3.5 h-3.5 stroke-[2.2]" />
              </span>
              <div className="leading-tight">
                <span className="block text-xs font-semibold">Prévia em tempo real</span>
                <span className="block text-[10px] text-white/75">
                  {activePresetMeta ? activePresetMeta.label : `Personalizado (${activeHex.toUpperCase()})`} ·{' '}
                  {themeMode === 'system' ? 'Tema Automático' : themeMode === 'dark' ? 'Modo Escuro' : 'Modo Claro'}
                </span>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 border border-white/25 backdrop-blur-md text-[10.5px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-300" />
              {preferences.currency}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl p-3 bg-white/14 border border-white/20 backdrop-blur-md">
              <span className="text-[10px] uppercase tracking-wider text-white/75 font-semibold block">
                Saldo Livre
              </span>
              <span className="text-base font-bold font-mono-numbers mt-0.5 block">
                {previewBalance}
              </span>
            </div>
            <div className="rounded-xl p-3 bg-white/14 border border-white/20 backdrop-blur-md">
              <span className="text-[10px] uppercase tracking-wider text-white/75 font-semibold block">
                Faturas do Mês
              </span>
              <span className="text-base font-bold font-mono-numbers mt-0.5 block">
                {previewExpense}
              </span>
            </div>
            <div className="rounded-xl p-3 bg-(--surface-card) border border-(--border-hairline) flex items-center justify-between gap-2 text-zinc-900 dark:text-zinc-100">
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 block">
                  Destaque
                </span>
                <span className="inline-flex items-center px-2 py-0.5 mt-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10.5px] font-semibold">
                  {preferences.reminderDays > 0 ? `Aviso ${preferences.reminderDays}d` : 'Sem aviso'}
                </span>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-[11px] font-semibold shadow-xs shrink-0">
                Ação
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Card 1: Modo de Tema (Claro / Escuro / Sistema) */}
      <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400">
            <Sun className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Modo de Exibição
            </h3>
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Escolha entre tema claro, escuro ou acompanhar automaticamente o sistema operacional
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {THEME_MODES.map((m) => {
            const Icon = m.icon;
            const isSelected = themeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectThemeMode(m.id)}
                aria-pressed={isSelected}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-3 ${
                  isSelected
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/35 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                    : 'bg-zinc-50/80 dark:bg-[#181b21] border-zinc-200 dark:border-[#242730] hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                {/* Mini window wireframe */}
                <div
                  className="h-12 rounded-xl border overflow-hidden flex flex-col border-zinc-300/70 dark:border-white/12"
                  style={
                    m.id === 'light'
                      ? { backgroundColor: `color-mix(in srgb, #f4f6f7 94%, ${activeHex} 6%)` }
                      : m.id === 'dark'
                        ? { backgroundColor: `color-mix(in srgb, #0b0e11 90%, ${activeHex} 10%)` }
                        : {
                            background: `linear-gradient(90deg, color-mix(in srgb, #f4f6f7 94%, ${activeHex} 6%) 0%, color-mix(in srgb, #f4f6f7 94%, ${activeHex} 6%) 50%, color-mix(in srgb, #0b0e11 90%, ${activeHex} 10%) 50%, color-mix(in srgb, #0b0e11 90%, ${activeHex} 10%) 100%)`,
                          }
                  }
                >
                  <div
                    className="h-4 w-full opacity-90"
                    style={{ backgroundColor: activeHex }}
                  />
                  <div className="flex-1 p-1.5 flex items-center gap-1.5">
                    <span
                      className={`h-3 flex-1 rounded-sm ${
                        m.id === 'dark' ? 'bg-white/10' : 'bg-white/90'
                      }`}
                    />
                    <span
                      className={`h-3 w-8 rounded-sm ${
                        m.id === 'dark' ? 'bg-white/15' : 'bg-white/80'
                      }`}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 block leading-tight">
                        {m.label}
                      </span>
                      <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400 block truncate">
                        {m.desc}
                      </span>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-3" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 2: Tema de Cor de Acento */}
      <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Cor de Acento & Cabeçalho Atmosférico
              </h3>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Aplica a paleta em botões, destaques e no degradê superior em tempo real
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#2a2d37] text-[11px] font-mono font-semibold text-zinc-700 dark:text-zinc-200">
              <span
                className="w-2.5 h-2.5 rounded-full ring-1 ring-black/10 dark:ring-white/20"
                style={{ backgroundColor: activeHex }}
              />
              {activeHex.toUpperCase()}
            </span>
            {activeAccent !== 'indigo' && (
              <button
                type="button"
                onClick={() => applyAccent('indigo')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-[#1c2028] hover:bg-zinc-200/80 dark:hover:bg-[#262a35] text-zinc-600 dark:text-zinc-300 text-[11px] font-semibold transition-colors cursor-pointer"
                title="Restaurar Ocean Teal padrão"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Padrão</span>
              </button>
            )}
          </div>
        </div>

        {/* 5 Presets Curados */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {ACCENT_PRESETS.map((t) => {
            const isSelected = activeAccent === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => applyAccent(t.id)}
                className={`relative p-3.5 rounded-2xl text-center flex flex-col items-center gap-2 transition-all duration-300 cursor-pointer border overflow-hidden group ${
                  isSelected
                    ? 'bg-zinc-50 dark:bg-zinc-800/90 border-2 shadow-md -translate-y-0.5'
                    : 'bg-zinc-50/80 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] hover:border-zinc-300 dark:hover:border-zinc-700 hover:-translate-y-0.5'
                }`}
                style={isSelected ? { borderColor: t.color, boxShadow: `0 8px 20px -6px ${t.color}40` } : {}}
              >
                {isSelected && (
                  <motion.div
                    layoutId="accentThemeGlow"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 opacity-10 pointer-events-none"
                    style={{ background: `radial-gradient(circle at 50% 0%, ${t.color}, transparent 75%)` }}
                  />
                )}
                <div
                  className="relative z-10 w-8 h-8 rounded-full border-2 border-white/80 shadow-md flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                  style={{ backgroundColor: t.color }}
                >
                  {isSelected && <Check className="w-4 h-4 text-white stroke-3 animate-in zoom-in-50 duration-200" />}
                </div>
                <div className="relative z-10">
                  <span className="text-xs font-semibold block text-zinc-900 dark:text-zinc-100">{t.label}</span>
                  <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 block mt-0.5">{t.desc}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Paleta de Cores Completa + Seletor Personalizado */}
        <div className="pt-4 border-t border-zinc-200/60 dark:border-[#242730] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-indigo-500" />
              Paleta Expandida
            </span>
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 font-medium">
              20 tons curados ou cor HEX livre
            </span>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {ACCENT_PALETTE_SWATCHES.map((swatch) => {
              const isSelected = activeHex.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => applyAccent(swatch.hex)}
                  aria-label={`Selecionar cor ${swatch.label}`}
                  aria-pressed={isSelected}
                  title={`${swatch.label} (${swatch.hex.toUpperCase()})`}
                  className={`group relative h-9 rounded-xl transition-all cursor-pointer flex items-center justify-center border ${
                    isSelected
                      ? 'scale-105 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#13151a] border-white/80 shadow-md'
                      : 'border-black/10 dark:border-white/10 hover:scale-105 hover:shadow-sm'
                  }`}
                  style={{
                    backgroundColor: swatch.hex,
                    ...(isSelected ? { ['--tw-ring-color' as string]: swatch.hex } : {}),
                  }}
                >
                  {isSelected && <Check className="w-4 h-4 text-white stroke-3 drop-shadow-xs" />}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730]">
            <div className="flex items-center gap-3 flex-wrap">
              <label className="relative flex items-center gap-2.5 cursor-pointer group">
                <span
                  className="w-9 h-9 rounded-xl border-2 border-white dark:border-[#2a2d37] shadow-sm flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                  style={{ backgroundColor: activeHex }}
                >
                  <Pipette className="w-4 h-4 text-white drop-shadow-xs" />
                </span>
                <input
                  type="color"
                  aria-label="Selecionar cor personalizada do sistema"
                  value={activeHex}
                  onChange={(e) => handleColorPickerChange(e.target.value)}
                  className="sr-only"
                />
                <div className="text-left">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 block leading-tight">
                    Cor personalizada
                  </span>
                  <span className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400">
                    Clique para abrir o seletor
                  </span>
                </div>
              </label>

              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="accent-hex-input"
                  className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400"
                >
                  HEX
                </label>
                <input
                  id="accent-hex-input"
                  type="text"
                  value={hexDraft}
                  onChange={(e) => handleHexInputChange(e.target.value)}
                  onBlur={() => setHexDraft(activeHex.toUpperCase())}
                  maxLength={7}
                  spellCheck={false}
                  placeholder="#156773"
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] text-xs font-mono font-semibold text-zinc-800 dark:text-zinc-100 uppercase focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 justify-end shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold">
                Destaque
              </span>
              <span className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold shadow-xs">
                Botão principal
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: Moeda Principal */}
      <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 text-indigo-600 dark:text-indigo-400">
            <Globe className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Moeda Principal do Sistema
            </h3>
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Formatação monetária aplicada no Caixa, Dashboard, faturas, assistente e relatórios
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CURRENCY_OPTIONS.map((c) => {
            const isSelected = preferences.currency === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => updatePreferences({ currency: c.id })}
                aria-pressed={isSelected}
                className={`p-4 text-center rounded-2xl transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-md ring-2 ring-indigo-500/20'
                    : 'bg-zinc-50 dark:bg-zinc-800/80 border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#262a35]'
                }`}
              >
                <span
                  className={`text-base font-bold block font-mono-numbers ${
                    isSelected ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                >
                  {c.symbol}
                </span>
                <span className="text-xs font-semibold block mt-1">{c.label}</span>
                <span
                  className={`text-[10.5px] font-medium block mt-0.5 font-mono-numbers ${
                    isSelected ? 'text-white/80' : 'text-zinc-400'
                  }`}
                >
                  {c.example}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 4: Privacidade & Animações (2 Colunas) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Modo Privacidade */}
        <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3 pb-2.5 border-b border-zinc-200/50 dark:border-white/10">
              <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                {preferences.privacyMode ? (
                  <EyeOff className="w-5 h-5 text-rose-500" />
                ) : (
                  <Eye className="w-5 h-5 text-indigo-500" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Modo Privacidade
                </h3>
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Oculta todos os valores monetários na tela
                </p>
              </div>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Substitui saldos, gráficos e lançamentos por{' '}
              <code className="text-indigo-600 dark:text-indigo-400 font-mono font-bold bg-indigo-500/10 px-1.5 py-0.5 rounded">
                {getCurrencySymbol(preferences.currency)} •••••
              </code>
              , ideal ao usar o app em público ou compartilhar tela.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {preferences.privacyMode ? 'Privacidade ativada' : 'Valores visíveis'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.privacyMode}
              aria-label="Alternar Modo Privacidade"
              onClick={() => updatePreferences({ privacyMode: !preferences.privacyMode })}
              className={`w-13 h-7 rounded-full transition-all relative p-1 cursor-pointer shrink-0 ${
                preferences.privacyMode ? 'bg-indigo-600' : 'bg-zinc-300 dark:bg-zinc-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                  preferences.privacyMode ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Animações e Transições Suaves */}
        <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3 pb-2.5 border-b border-zinc-200/50 dark:border-white/10">
              <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <Wand2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Animações & Transições
                </h3>
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Movimento reduzido para conforto visual ou economia de bateria
                </p>
              </div>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Desative para tornar trocas de aba, modais e gráficos instantâneos sem animações decorativas.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {preferences.animatedBg ? 'Animações suaves ativadas' : 'Movimento reduzido ativado'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.animatedBg}
              aria-label="Alternar animações e transições suaves"
              onClick={() => updatePreferences({ animatedBg: !preferences.animatedBg })}
              className={`w-13 h-7 rounded-full transition-all relative p-1 cursor-pointer shrink-0 ${
                preferences.animatedBg ? 'bg-indigo-600' : 'bg-zinc-300 dark:bg-zinc-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                  preferences.animatedBg ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Card 5: Alertas de Vencimento & Recebimento */}
      <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/25 text-amber-600 dark:text-amber-400">
              <Bell className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Antecedência dos Alertas de Vencimento
              </h3>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Controla o sininho de notificações, os alertas do Dashboard e o destaque de faturas e receitas próximas
              </p>
            </div>
          </div>

          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
            {preferences.reminderDays === 0
              ? 'Alertas antecipados desativados'
              : `Avisar com ${preferences.reminderDays} ${preferences.reminderDays === 1 ? 'dia' : 'dias'}`}
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 bg-zinc-100 dark:bg-[#181b21] p-1.5 rounded-2xl border border-zinc-200 dark:border-[#242730]">
          {REMINDER_OPTIONS.map((opt) => {
            const isSelected = preferences.reminderDays === opt.days;
            return (
              <button
                key={opt.days}
                type="button"
                onClick={() => updatePreferences({ reminderDays: opt.days })}
                aria-pressed={isSelected}
                className={`py-2 px-2 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap text-center ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
      {/* Card 6: Adiamento Automático de Faturas Vencidas */}
      <div className="bg-(--surface-card) border border-(--border-hairline) rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/15 border border-sky-500/25 text-sky-600 dark:text-sky-400">
              <CalendarClock className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Adiamento Automático de Faturas Vencidas
              </h3>
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Transfere automaticamente faturas avulsas ou parceladas vencidas para o próximo mês (faturas fixas são mantidas no mês original)
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              preferences.autoPostponeOverdue === 'off'
                ? 'bg-zinc-500/12 text-zinc-600 dark:text-zinc-300'
                : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
            }`}
          >
            {preferences.autoPostponeOverdue === 'off'
              ? 'Desativado'
              : preferences.autoPostponeOverdue === 'month_turn'
                ? 'Ativo · Ao virar o mês'
                : `Ativo · Após ${preferences.autoPostponeAfterDays} ${preferences.autoPostponeAfterDays === 1 ? 'dia' : 'dias'}`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {AUTO_POSTPONE_MODES.map((modeOption) => {
            const isSelected = preferences.autoPostponeOverdue === modeOption.id;
            return (
              <button
                key={modeOption.id}
                type="button"
                onClick={() => updatePreferences({ autoPostponeOverdue: modeOption.id })}
                aria-pressed={isSelected}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                  isSelected
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/35 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'bg-(--surface-subtle) border-(--border-hairline) hover:border-(--border-strong)'
                }`}
              >
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 block leading-tight">
                    {modeOption.label}
                  </span>
                  <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400 block mt-1 leading-snug">
                    {modeOption.desc}
                  </span>
                </div>
                {isSelected && (
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 stroke-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {preferences.autoPostponeOverdue === 'after_days' && (
          <div className="space-y-2 pt-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
              Aguardar quantos dias de atraso antes de mover?
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 bg-(--surface-subtle) p-1.5 rounded-2xl border border-(--border-hairline)">
              {AUTO_POSTPONE_DAYS_OPTIONS.map((opt) => {
                const isSelected = preferences.autoPostponeAfterDays === opt.days;
                return (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => updatePreferences({ autoPostponeAfterDays: opt.days })}
                    aria-pressed={isSelected}
                    className={`py-2 px-2 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap text-center ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {preferences.autoPostponeOverdue !== 'off' && (
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Faturas adiadas recebem a etiqueta <span className="font-semibold text-sky-600 dark:text-sky-400">De Mês/Ano</span> para você identificar facilmente o mês original (considera atrasos dos últimos 90 dias).
          </p>
        )}
      </div>
    </div>
  );
};
