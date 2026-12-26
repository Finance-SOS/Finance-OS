import { createPortal } from 'react-dom';
import { PlusIcon } from 'lucide-react';
import { NAV_TABS, type AppTab } from './headerUtils';
import { triggerNativeHaptic } from '../../lib/nativeAndroid';

interface MobileMenuProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;
  onOpenNewTransaction: (type?: 'expense' | 'income') => void;
}

export function MobileMenu({
  currentTab,
  setCurrentTab,
  onOpenNewTransaction,
}: MobileMenuProps) {
  const navBar = (
    <nav
      data-tour="mobile-nav"
      aria-label="Navegação mobile"
      className="mobile-bottom-nav select-none lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-(--surface-card)/95 backdrop-blur-xl border-t border-(--border-hairline) px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(12,18,22,0.12)] print:hidden"
    >
      <div className="grid grid-cols-7 items-center max-w-lg mx-auto">
        {NAV_TABS.slice(0, 3).map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                triggerNativeHaptic('light');
                setCurrentTab(tab.id);
              }}
              className={`flex flex-col items-center justify-center py-1 px-0.5 min-w-0 rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-300 font-semibold'
                  : 'text-zinc-400 dark:text-zinc-500 font-medium'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
              <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">{tab.shortLabel}</span>
            </button>
          );
        })}

        <div className="flex items-center justify-center">
          <button
            type="button"
            data-tour="mobile-add"
            onClick={() => {
              triggerNativeHaptic('medium');
              onOpenNewTransaction(currentTab === 'incomes' ? 'income' : 'expense');
            }}
            className="w-11 h-11 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/30 flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
            aria-label={currentTab === 'incomes' ? 'Nova receita' : 'Nova fatura'}
          >
            <PlusIcon className="w-5 h-5 stroke-[2.4]" />
          </button>
        </div>

        {NAV_TABS.slice(3).map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                triggerNativeHaptic('light');
                setCurrentTab(tab.id);
              }}
              className={`flex flex-col items-center justify-center py-1 px-0.5 min-w-0 rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-300 font-semibold'
                  : 'text-zinc-400 dark:text-zinc-500 font-medium'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
              <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );

  if (typeof document !== 'undefined') {
    return createPortal(navBar, document.body);
  }
  return navBar;
}
