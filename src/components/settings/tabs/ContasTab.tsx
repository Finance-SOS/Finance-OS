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
  const availableSuggestions = ACCOUNT_SUGGESTIONS.filter(
    (s) => !accounts.some((a) => a.label.toLowerCase() === s.toLowerCase())
  );

  return (
    <div className="velora-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-(--border-hairline)">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <CreditCard className="w-4.5 h-4.5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <span>Contas, Bancos e Carteiras</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-(--surface-subtle) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300 font-mono-numbers font-medium">
                {accounts.length}
              </span>
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Cadastre suas contas correntes, cartões de crédito e carteiras de investimento.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddAccount()}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs self-start sm:self-auto shrink-0"
        >
          <PlusIcon className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Nova Conta</span>
        </button>
      </div>

      {/* Quick Suggestions Chips */}
      {availableSuggestions.length > 0 && (
        <div className="space-y-2.5 p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block">
            Adição rápida com 1 clique
          </span>
          <div className="flex flex-wrap gap-1.5">
            {availableSuggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onAddAccount(s)}
                className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-(--surface-card) border border-(--border-hairline) hover:border-indigo-500/40 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <PlusIcon className="w-3 h-3 text-indigo-500 dark:text-indigo-400" />
                <span>{s}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Accounts List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-132 overflow-y-auto pr-1">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="bg-(--surface-subtle) p-3 rounded-2xl flex items-center gap-2.5 border border-(--border-hairline) hover:border-(--border-strong) transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-(--surface-card) border border-(--border-hairline) flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <Wallet className="w-4 h-4" />
            </div>

            <input
              type="text"
              value={acc.label}
              onChange={(e) => onUpdateAccount(acc.id, e.target.value)}
              placeholder="Nome da conta (ex: Nubank, Itaú)"
              className="flex-1 min-w-0 bg-(--surface-card) border border-(--border-hairline) rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />

            <button
              type="button"
              onClick={() => onRemoveAccount(acc.id)}
              className="p-2 text-zinc-400 hover:text-rose-500 transition-colors cursor-pointer rounded-xl hover:bg-rose-500/10 shrink-0"
              title="Excluir Conta"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}

        {accounts.length === 0 && (
          <div className="col-span-full py-8 text-center text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Nenhuma conta cadastrada. Clique em &ldquo;Nova Conta&rdquo; ou use uma sugestão acima.
          </div>
        )}
      </div>
    </div>
  );
};
