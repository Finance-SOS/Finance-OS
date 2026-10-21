import React from 'react';
import { exportBackupData } from '../../../lib/settings';
import { Database, Download, Upload, RotateCcw } from 'lucide-react';

interface DadosTabProps {
  onImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetWorkspace: () => void;
  showResetConfirm: boolean;
  setShowResetConfirm: (show: boolean) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const DadosTab: React.FC<DadosTabProps> = ({
  onImportFile,
  onResetWorkspace,
  showResetConfirm,
  setShowResetConfirm,
  fileInputRef,
}) => {
  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 animate-in fade-in">
      <div className="flex items-center gap-3 pb-3 border-b border-slate-200/50 dark:border-white/10">
        <div className="p-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
          <Database className="w-5 h-5 stroke-[2.5]" />
        </div>
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-zinc-100">
            Gerenciamento de Dados & Backup
          </h2>
          <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
            Exporte com segurança seus lançamentos ou restaure um backup em JSON
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Export JSON Backup */}
        <div className="bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-black text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Download className="w-4 h-4 text-indigo-500" /> Exportar Backup JSON
            </p>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
              Baixe um arquivo seguro contendo todas as faturas, categorias, contas e orçamentos.
            </p>
          </div>
          <button
            type="button"
            onClick={exportBackupData}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-300 rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs"
          >
            <Download className="w-4 h-4" /> Baixar Arquivo
          </button>
        </div>

        {/* Import JSON Backup */}
        <div className="bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-black text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-indigo-500" /> Importar Backup
            </p>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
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
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-zinc-200 rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs"
          >
            <Upload className="w-4 h-4" /> Selecionar Arquivo
          </button>
        </div>

        {/* Reset Workspace */}
        <div className="bg-slate-50 dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-black text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Restaurar Padrões
            </p>
            <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 mt-1">
              Limpa os dados locais e redefine a planilha para a configuração original.
            </p>
          </div>
          {showResetConfirm ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onResetWorkspace}
                className="flex-1 py-2 bg-rose-600 text-white rounded-xl text-xs font-black hover:bg-rose-700 transition-all cursor-pointer shadow-xs"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-zinc-400 rounded-xl text-xs font-extrabold cursor-pointer shadow-xs"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl text-xs font-black transition-all hover:bg-rose-500/25 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-4 h-4" /> Redefinir Dados
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
