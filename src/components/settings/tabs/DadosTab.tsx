import React from 'react';
import { exportBackupData } from '../../../lib/settings';
import { Database, Download, Upload, RotateCcw, Info, Cpu, Layers, ShieldCheck, CheckCircle2, Sparkles, Cloud, CreditCard, Target, SlidersHorizontal, Receipt, TrendingUp, Folder, StickyNote, ShoppingBag, PiggyBank } from 'lucide-react';
import { APP_INFO } from '../../../lib/constants';

interface DadosTabProps {
  onImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetWorkspace: () => void;
  showResetConfirm: boolean;
  setShowResetConfirm: (show: boolean) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  isDatabaseConnected?: boolean;
}

export const DadosTab: React.FC<DadosTabProps> = ({
  onImportFile,
  onResetWorkspace,
  showResetConfirm,
  setShowResetConfirm,
  fileInputRef,
  isDatabaseConnected,
}) => {
  const isOnline =
    isDatabaseConnected !== undefined
      ? isDatabaseConnected
      : typeof window !== 'undefined' && localStorage.getItem('db_online') === 'true';
  return (
    <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-6 shadow-sm space-y-6 animate-in fade-in">
      <div className="flex items-center gap-3 pb-3 border-b border-zinc-200/50 dark:border-white/10">
        <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
          <Database className="w-5 h-5 stroke-[2.5]" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Gerenciamento de Dados & Backup
          </h2>
          <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
            Exporte com segurança seus lançamentos ou restaure um backup em JSON
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Export JSON Backup */}
        <div className="bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-5 rounded-2xl space-y-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Download className="w-4 h-4 text-indigo-500" /> Exportar Backup JSON
            </p>
            <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-1">
              Baixe um arquivo seguro contendo todas as faturas, categorias, contas e orçamentos.
            </p>
          </div>
          <button
            type="button"
            onClick={exportBackupData}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] hover:bg-zinc-50 dark:hover:bg-[#262a35] text-indigo-600 dark:text-indigo-300 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs"
          >
            <Download className="w-4 h-4" /> Baixar Arquivo
          </button>
        </div>

        {/* Import JSON Backup */}
        <div className="bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-5 rounded-2xl space-y-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-indigo-500" /> Importar Backup
            </p>
            <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-1">
              Restaure seus lançamentos enviando um arquivo de backup previamente exportado.
            </p>
          </div>
          <input
            type="file"
            accept=".json"
            ref={fileInputRef}
            onChange={onImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] hover:bg-zinc-50 dark:hover:bg-[#262a35] text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs"
          >
            <Upload className="w-4 h-4" /> Selecionar Arquivo
          </button>
        </div>

        {/* Reset Workspace */}
        <div className="bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] p-5 rounded-2xl space-y-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Restaurar Padrões
            </p>
            <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-1">
              Limpa os dados locais e redefine a planilha para a configuração original.
            </p>
          </div>
          {showResetConfirm ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onResetWorkspace}
                className="flex-1 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-700 transition-all cursor-pointer shadow-xs"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2 bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-600 dark:text-zinc-400 rounded-xl text-xs font-semibold cursor-pointer shadow-xs"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-semibold transition-all hover:bg-rose-500/25 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-4 h-4" /> Redefinir Dados
            </button>
          )}
        </div>
      </div>

      {/* MongoDB Atlas Cloud Sync & Database Tables Section */}
      <div className="pt-6 border-t border-zinc-200/60 dark:border-[#242730] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400">
              <Cloud className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                Tabelas no Banco de Dados (MongoDB Atlas)
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                  isOnline
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                  {isOnline ? 'Atlas Conectado' : 'Modo Offline / Cache'}
                </span>
              </h3>
              <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                {isOnline
                  ? 'Sincronização em tempo real ativada (Categorias, Contas, Tetos e Preferências)'
                  : 'Sem conexão com o banco no momento. Alterações ficam em cache local até reconectar.'}
              </p>
            </div>
          </div>

          <div className={`flex items-center gap-2 px-3.5 py-2 border rounded-xl text-xs font-semibold shadow-xs shrink-0 self-start sm:self-auto ${
            isOnline
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
              : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
          }`}>
            <CheckCircle2 className={`w-4 h-4 ${isOnline ? 'text-emerald-500' : 'text-amber-500'}`} />
            <span>{isOnline ? 'Sincronização Automática Ativa' : 'Aguardando Reconexão'}</span>
          </div>
        </div>

        {/* Database Tables Status Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
              <Receipt className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-rose-500 uppercase tracking-wider">Tabela: transactions</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Faturas & Despesas</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-teal-500/10 text-teal-500">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-teal-500 uppercase tracking-wider">Tabela: incomes</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Receitas & Entradas</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-indigo-500 uppercase tracking-wider">Tabela: categories</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Categorias de Gastos</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
              <CreditCard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-blue-500 uppercase tracking-wider">Tabela: accounts</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Contas & Cartões</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <Target className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-emerald-500 uppercase tracking-wider">Tabela: budgets</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Tetos Orçamentários</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-violet-500/10 text-violet-500">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-violet-500 uppercase tracking-wider">Tabela: preferences</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Preferências & Sistema</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
              <Folder className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-purple-500 uppercase tracking-wider">Tabela: folders</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Pastas & Projetos</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <StickyNote className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-amber-500 uppercase tracking-wider">Tabela: notes</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Notas Financeiras</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-sky-500 uppercase tracking-wider">Tabela: futurepurchases</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Compras Futuras</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730] flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <PiggyBank className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold text-emerald-500 uppercase tracking-wider">Tabela: savingsgoals</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Metas de Economia</div>
            </div>
          </div>
        </div>
      </div>

      {/* Software Version & System Information Section */}
      <div className="pt-6 border-t border-zinc-200/60 dark:border-[#242730] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400">
              <Info className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                Sobre o Software
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  v{APP_INFO.version}
                </span>
              </h3>
              <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                Informações de compilação, versão ativa e ambiente do sistema
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-[11px] font-bold px-3 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-[#2f333e] font-mono">
              Build {APP_INFO.build}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Card 1: Versão */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730]">
            <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-500 text-[10px] font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              Versão do Aplicativo
            </div>
            <div className="mt-1.5 text-base font-semibold text-zinc-900 dark:text-zinc-100 font-mono">
              v{APP_INFO.version}
            </div>
            <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-0.5">
              Edição {APP_INFO.releaseName} ({APP_INFO.releaseDate})
            </div>
          </div>

          {/* Card 2: Frontend */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730]">
            <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-500 text-[10px] font-semibold uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-blue-500" />
              Interface & Motor
            </div>
            <div className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              React 19 & Vite 8
            </div>
            <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-0.5">
              Tailwind CSS v4 • SPA Otimizada
            </div>
          </div>

          {/* Card 3: Backend & Dados */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730]">
            <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-500 text-[10px] font-semibold uppercase tracking-wider">
              <Cpu className="w-3.5 h-3.5 text-emerald-500" />
              Sincronização
            </div>
            <div className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              MongoDB + Local Cache
            </div>
            <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-0.5">
              Sincronização Híbrida Ativa
            </div>
          </div>

          {/* Card 4: Segurança */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#181b21] border border-zinc-200/80 dark:border-[#242730]">
            <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-500 text-[10px] font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-violet-500" />
              Segurança & Status
            </div>
            <div className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 inline" />
              Sistema Protegido
            </div>
            <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-0.5">
              JWT • Bcrypt • Helmet Ativos
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
