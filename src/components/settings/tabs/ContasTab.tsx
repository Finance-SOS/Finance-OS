import React from 'react';
import { CustomAccount } from '../../../lib/settings';
import { ACCOUNT_SUGGESTIONS } from '../settingsConstants';
import { CreditCard, PlusIcon, Wallet, Trash2 } from 'lucide-react';

interface ContasTabProps {
  accounts: CustomAccount[];
  onAddAccount: (label?: string) => void;
  onRemoveAccount: (id: string) => void;
  onUpdateAccount: (id: string, label: string) => void;
}

export const ContasTab: React.FC<ContasTabProps> = ({
  accounts,
  onAddAccount,
  onRemoveAccount,
  onUpdateAccount,
}) => {
  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/50 dark:border-white/10">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-zinc-100 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-500" />
            <span>Contas, Bancos e Carteiras</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-mono">
              {accounts.length}
            </span>
          </h2>
          <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            Cadastre suas contas correntes, cartões de crédito e carteiras de investimento
          </p>
        </div>

        <button 
          type="button"
          onClick={() => onAddAccount()} 
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md self-start sm:self-auto"
        >
          <PlusIcon className="w-4 h-4 stroke-[2.5]" />
          <span>Nova Conta</span>
        </button>
      </div>

      {/* Quick Suggestions Chips */}
      <div className="space-y-2 p-4 rounded-2xl bg-slate-50 dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
          Adição Rápida com 1 Clique:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {ACCOUNT_SUGGESTIONS.filter(s => !accounts.some(a => a.label.toLowerCase() === s.toLowerCase())).map(s => (
            <button
              key={s}
              type="button"
              onClick={() => onAddAccount(s)}
              className="px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 text-slate-700 dark:text-zinc-300 transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <PlusIcon className="w-3 h-3 text-indigo-500" />
              <span>{s}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Accounts List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-125 overflow-y-auto pr-1">
        {accounts.map(acc => (
          <div key={acc.id} className="bg-slate-50 dark:bg-[#0d1424] p-3 rounded-2xl flex items-center gap-2.5 border border-slate-200 dark:border-slate-800 hover:border-indigo-400/40 transition-all">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            
            <input 
              type="text" 
              value={acc.label}
              onChange={e => onUpdateAccount(acc.id, e.target.value)}
              placeholder="Nome da conta (ex: Nubank, Itaú)"
              className="flex-1 min-w-0 bg-white dark:bg-[#0a0f1d] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-black text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 shadow-xs"
            />

            <button 
              type="button"
              onClick={() => onRemoveAccount(acc.id)} 
              className="p-2 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer rounded-xl hover:bg-rose-500/10 shrink-0"
              title="Excluir Conta"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}

        {accounts.length === 0 && (
          <div className="col-span-full py-8 text-center text-xs font-bold text-slate-500 dark:text-zinc-400">
            Nenhuma conta cadastrada. Clique em "Nova Conta" ou use uma sugestão acima.
          </div>
        )}
      </div>
    </div>
  );
};
