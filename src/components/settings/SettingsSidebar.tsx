import React from 'react';
import {
  Palette,
  CreditCard,
  Target,
  Database,
  Layers,
  ShieldCheck,
  LogOut,
  User,
  LucideIcon,
} from 'lucide-react';
import { APP_INFO } from '../../lib/constants';
import { resolveAvatarSrc } from '../../lib/avatars';
import { UserProfile } from '../../types';
import { SettingsTab } from './settingsConstants';

export interface SettingsNavItem {
  id: SettingsTab;
  label: string;
  desc: string;
  icon: LucideIcon;
  badge?: number;
}

export interface SettingsNavSection {
  groupTitle: string;
  items: SettingsNavItem[];
}

export function buildSettingsNavSections(
  categoriesCount: number,
  accountsCount: number
): SettingsNavSection[] {
  return [
    {
      groupTitle: 'Conta & Perfil',
      items: [
        {
          id: 'perfil',
          label: 'Meu Perfil',
          desc: 'Foto, nome e dados pessoais',
          icon: User,
        },
      ],
    },
    {
      groupTitle: 'Preferências & Sistema',
      items: [
        {
          id: 'aparencia',
          label: 'Aparência & Moeda',
          desc: 'Temas, moeda e privacidade',
          icon: Palette,
        },
        {
          id: 'seguranca',
          label: 'Sessão & Segurança',
          desc: 'Tempo limite e inatividade',
          icon: ShieldCheck,
        },
      ],
    },
    {
      groupTitle: 'Gestão Financeira',
      items: [
        {
          id: 'categorias',
          label: 'Categorias de Gastos',
          desc: 'Cores, ícones e títulos',
          icon: Layers,
          badge: categoriesCount,
        },
        {
          id: 'contas',
          label: 'Contas & Bancos',
          desc: 'Métodos de pagamento',
          icon: CreditCard,
          badge: accountsCount,
        },
        {
          id: 'orcamentos',
          label: 'Tetos & Metas',
          desc: 'Limites de gastos mensais',
          icon: Target,
        },
      ],
    },
    {
      groupTitle: 'Armazenamento & Dados',
      items: [
        {
          id: 'dados',
          label: 'Backup & Restauração',
          desc: 'Exportar, importar e reset',
          icon: Database,
        },
      ],
    },
  ];
}

interface SettingsMobileNavProps {
  sections: SettingsNavSection[];
  activeTab: SettingsTab;
  onSelectTab: (tab: SettingsTab) => void;
}

export const SettingsMobileNav: React.FC<SettingsMobileNavProps> = ({
  sections,
  activeTab,
  onSelectTab,
}) => (
  <div className="lg:hidden bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-1.5 shadow-2xs">
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
      {sections
        .flatMap((s) => s.items)
        .map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1c1f27]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
              {typeof item.badge === 'number' && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
    </div>
  </div>
);

interface SettingsSidebarProps {
  sections: SettingsNavSection[];
  activeTab: SettingsTab;
  onSelectTab: (tab: SettingsTab) => void;
  currentUser: UserProfile | null;
  onTerminateSession: () => void;
}

export const SettingsSidebar: React.FC<SettingsSidebarProps> = ({
  sections,
  activeTab,
  onSelectTab,
  currentUser,
  onTerminateSession,
}) => (
  <aside className="hidden lg:block lg:sticky lg:top-6 space-y-4">
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 shadow-sm space-y-5">
      {sections.map((section, idx) => (
        <div key={idx} className="space-y-1">
          <div className="px-3 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            {section.groupTitle}
          </div>
          <div className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left transition-all cursor-pointer border ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md border-indigo-500/40 ring-1 ring-white/20'
                      : 'bg-transparent hover:bg-zinc-50 dark:hover:bg-[#1f232c]/60 border-transparent text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  <div
                    className={`p-1.5 rounded-xl shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-zinc-100 dark:bg-[#1c2028] text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    <Icon className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate">{item.label}</div>
                    <div
                      className={`text-[10px] truncate ${
                        isActive ? 'text-indigo-100' : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                    >
                      {item.desc}
                    </div>
                  </div>
                  {typeof item.badge === 'number' && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold shrink-0 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Quick Session Info Card in Sidebar */}
      {currentUser && (
        <div className="pt-3 border-t border-zinc-200/60 dark:border-[#242730] px-2 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold shrink-0 overflow-hidden">
              {resolveAvatarSrc(currentUser.avatar) ? (
                <img
                  src={resolveAvatarSrc(currentUser.avatar)!}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{(currentUser.name?.[0] || currentUser.email?.[0] || 'U').toUpperCase()}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                {currentUser.name || currentUser.email?.split('@')[0] || 'Usuário'}
              </div>
              <div className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">
                {currentUser.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onTerminateSession}
            aria-label="Encerrar sessão"
            className="p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer shrink-0"
            title="Encerrar Sessão"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Software Version Info Card in Sidebar */}
      <div className="pt-3 border-t border-zinc-200/60 dark:border-[#242730] px-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
            Versão {APP_INFO.version}
          </span>
        </div>
        <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-400">
          Build {APP_INFO.build}
        </span>
      </div>
    </div>
  </aside>
);
