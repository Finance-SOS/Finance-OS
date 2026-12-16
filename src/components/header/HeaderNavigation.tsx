import { NAV_TABS, type AppTab } from './headerUtils';

interface HeaderNavigationProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;
}

export function HeaderNavigation({ currentTab, setCurrentTab }: HeaderNavigationProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="hidden lg:flex items-center gap-0.5 xl:gap-1 p-1 xl:p-1.5 rounded-full bg-white/12 border border-white/20 backdrop-blur-md shadow-sm min-w-0"
    >
      {NAV_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => setCurrentTab(tab.id)}
            className={`relative flex items-center gap-1.5 px-2.5 xl:px-3 2xl:px-3.5 py-1.5 xl:py-2 rounded-full text-xs xl:text-[13px] transition-all cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-white text-indigo-900 font-semibold shadow-sm'
                : 'text-white/80 hover:text-white hover:bg-white/10 font-medium'
            }`}
          >
            <Icon
              className={`w-3.5 h-3.5 shrink-0 ${
                isActive ? 'text-indigo-600 stroke-[2.3]' : 'text-white/75 stroke-[1.9]'
              }`}
            />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
