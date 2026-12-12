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
  return (
    <div className="mobile-bottom-nav select-none lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#0f1a20]/95 backdrop-blur-xl border-t border-zinc-200/80 dark:border-white/10 px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(12,38,46,0.08)]">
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
                  ? 'text-[#156773] dark:text-teal-300 font-semibold'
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
            onClick={() => {
              triggerNativeHaptic('medium');
              onOpenNewTransaction(currentTab === 'incomes' ? 'income' : 'expense');
            }}
            className="w-11 h-11 rounded-full bg-[#156773] hover:bg-[#11555f] text-white shadow-md shadow-[#156773]/30 flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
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
                  ? 'text-[#156773] dark:text-teal-300 font-semibold'
                  : 'text-zinc-400 dark:text-zinc-500 font-medium'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
              <span className="text-[10px] leading-tight mt-0.5 truncate max-w-full">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
