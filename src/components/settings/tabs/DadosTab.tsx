import React, { useState } from 'react';
import { exportBackupData } from '../../../lib/settings';
import { deleteUserAccountPermanently } from '../../../lib/session';
import { openCookiePreferencesModal, useCookieConsent } from '../../../lib/consent';
import {
  Database,
  Download,
  Upload,
  RotateCcw,
  Info,
  Cpu,
  Layers,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Cookie,
  Trash2,
  AlertTriangle,
  Loader2,
  FileText,
} from 'lucide-react';
import { APP_INFO } from '../../../lib/constants';
import { StatusPill } from '../../ui/StatusPill';
import type { PublicPageSlug } from '../../../lib/adsense';

interface DadosTabProps {
  onImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetWorkspace: () => void;
  showResetConfirm: boolean;
  setShowResetConfirm: (show: boolean) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onAccountDeleted?: () => void;
  onOpenPublicPage?: (page: PublicPageSlug) => void;
}

export const DadosTab: React.FC<DadosTabProps> = ({
  onImportFile,
  onResetWorkspace,
  showResetConfirm,
  setShowResetConfirm,
  fileInputRef,
  onAccountDeleted,
  onOpenPublicPage,
}) => {
  const { consent } = useCookieConsent();
  const [showDeleteForm, setShowDeleteForm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError('');
    if (!deletePassword) {
      setDeleteError('Informe sua senha atual para confirmar a exclusão.');
      return;
    }
    if (!deleteConfirmed) {
      setDeleteError('Marque a confirmação de que entende que a exclusão é permanente.');
      return;
    }

    setIsDeletingAccount(true);
    const result = await deleteUserAccountPermanently(deletePassword);
    setIsDeletingAccount(false);

    if (!result.success) {
      setDeleteError(result.error || 'Não foi possível excluir a conta.');
      return;
    }

    if (onAccountDeleted) {
      onAccountDeleted();
    } else {
      window.location.reload();
    }
  };
  return (
    <div className="velora-card p-5 sm:p-6 space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-(--border-hairline)">
        <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
          <Database className="w-4.5 h-4.5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Gerenciamento de Dados & Backup
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Exporte seus lançamentos com segurança ou restaure um backup em JSON.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Export JSON Backup */}
        <div className="bg-(--surface-subtle) border border-(--border-hairline) p-4 sm:p-5 rounded-2xl space-y-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Download className="w-4 h-4 text-indigo-500" /> Exportar Backup JSON
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Baixe um arquivo contendo todas as faturas, categorias, contas e orçamentos.
            </p>
          </div>
          <button
            type="button"
            onClick={exportBackupData}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-(--surface-card) border border-(--border-hairline) hover:border-indigo-500/40 text-indigo-600 dark:text-indigo-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" /> Baixar Arquivo
          </button>
        </div>

        {/* Import JSON Backup */}
        <div className="bg-(--surface-subtle) border border-(--border-hairline) p-4 sm:p-5 rounded-2xl space-y-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-indigo-500" /> Importar Backup
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Restaure seus lançamentos enviando um arquivo JSON exportado anteriormente.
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
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-(--surface-card) border border-(--border-hairline) hover:border-(--border-strong) text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" /> Selecionar Arquivo
          </button>
        </div>

        {/* Reset Workspace */}
        <div className="bg-(--surface-subtle) border border-(--border-hairline) p-4 sm:p-5 rounded-2xl space-y-3 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Restaurar Padrões
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Limpa os dados locais e redefine a planilha para a configuração original.
            </p>
          </div>
          {showResetConfirm ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onResetWorkspace}
                className="flex-1 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2 bg-(--surface-card) border border-(--border-hairline) text-zinc-600 dark:text-zinc-300 rounded-xl text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 rounded-xl text-xs font-semibold transition-colors hover:bg-rose-500/18 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Redefinir Dados
            </button>
          )}
        </div>
      </div>

      {/* Privacidade, Consentimento e Direitos LGPD */}
      <div className="pt-5 border-t border-(--border-hairline) space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/12 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Cookie className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Privacidade, Cookies & Direitos do Titular (LGPD)
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Gerencie seu consentimento, consulte documentos legais ou solicite exclusão definitiva.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCookiePreferencesModal}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-(--surface-subtle) hover:bg-(--surface-elevated) border border-(--border-hairline) text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer shrink-0"
          >
            <Cookie className="w-3.5 h-3.5 text-indigo-500" />
            <span>Preferências de Cookies ({consent.ads ? 'Anúncios ativos' : 'Somente essenciais'})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onOpenPublicPage?.('privacidade')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-zinc-700 dark:text-zinc-300 hover:border-indigo-500/40 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
            Política de Privacidade
          </button>
          <button
            type="button"
            onClick={() => onOpenPublicPage?.('cookies')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-zinc-700 dark:text-zinc-300 hover:border-indigo-500/40 transition-colors cursor-pointer"
          >
            <Cookie className="w-3.5 h-3.5 text-amber-500" />
            Política de Cookies
          </button>
          <button
            type="button"
            onClick={() => onOpenPublicPage?.('termos')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-zinc-700 dark:text-zinc-300 hover:border-indigo-500/40 transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-500" />
            Termos de Uso & Consumidor
          </button>
        </div>

        {/* Exclusão Definitiva de Conta e Dados (LGPD Art. 18, VI) */}
        <div className="p-5 rounded-2xl bg-rose-500/5 border border-rose-500/25 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  Excluir Conta e Todos os Dados Permanentemente (LGPD)
                </h4>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  Remove definitivamente do banco de dados seu perfil, faturas, receitas, pastas, categorias, contas, orçamentos, notas, compras futuras e metas. Recomendamos exportar um backup JSON antes.
                </p>
              </div>
            </div>

            {!showDeleteForm && (
              <button
                type="button"
                onClick={() => {
                  setShowDeleteForm(true);
                  setDeleteError('');
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir minha conta</span>
              </button>
            )}
          </div>

          {showDeleteForm && (
            <form onSubmit={handleDeleteAccount} className="pt-3 border-t border-rose-500/20 space-y-3">
              {deleteError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl">
                  {deleteError}
                </p>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Confirme sua senha atual para prosseguir
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Digite sua senha atual"
                  className="w-full sm:max-w-sm h-10 px-3 rounded-xl text-xs bg-(--surface-card) border border-rose-300 dark:border-rose-500/40 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                  required
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={deleteConfirmed}
                  onChange={(e) => setDeleteConfirmed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-rose-400 text-rose-600 focus:ring-rose-500 cursor-pointer"
                />
                <span>
                  Entendo que esta ação é <strong>irreversível</strong> e apagará definitivamente minha conta e todos os meus registros financeiros do servidor.
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isDeletingAccount}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  {isDeletingAccount ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  <span>Confirmar exclusão definitiva</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteForm(false);
                    setDeletePassword('');
                    setDeleteConfirmed(false);
                    setDeleteError('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-(--surface-card) border border-(--border-hairline) text-xs font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Software Version & System Information Section */}
      <div className="pt-5 border-t border-(--border-hairline) space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Info className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <span>Sobre o Software</span>
                <StatusPill tone="success" size="xs" className="font-mono">
                  v{APP_INFO.version}
                </StatusPill>
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Informações de compilação, versão ativa e ambiente do sistema.
              </p>
            </div>
          </div>

          <span className="self-start sm:self-auto text-[11px] font-medium px-2.5 py-1 rounded-full bg-(--surface-subtle) text-zinc-600 dark:text-zinc-300 border border-(--border-hairline) font-mono">
            Build {APP_INFO.build}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
            <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 text-[10.5px] font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              Versão
            </div>
            <div className="mt-1.5 text-base font-semibold text-zinc-900 dark:text-zinc-100 font-mono-numbers">
              v{APP_INFO.version}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Edição {APP_INFO.releaseName} ({APP_INFO.releaseDate})
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
            <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 text-[10.5px] font-semibold uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-blue-500" />
              Interface & Motor
            </div>
            <div className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              React 19 & Vite 8
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Tailwind CSS v4 • SPA Otimizada
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
            <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 text-[10.5px] font-semibold uppercase tracking-wider">
              <Cpu className="w-3.5 h-3.5 text-emerald-500" />
              Sincronização
            </div>
            <div className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              MongoDB + Local Cache
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Sincronização Híbrida Ativa
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-(--surface-subtle) border border-(--border-hairline)">
            <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 text-[10.5px] font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-violet-500" />
              Segurança & Status
            </div>
            <div className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 inline" />
              Sistema Protegido
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              JWT • Bcrypt • Helmet Ativos
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
