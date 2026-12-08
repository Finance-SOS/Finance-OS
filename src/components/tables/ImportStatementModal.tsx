import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Check,
  CreditCard,
  FileSpreadsheet,
  Folder,
  Loader2,
  RefreshCw,
  Sparkles,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { Transaction } from '../../types';
import { useSettings } from '../../lib/settings';
import { formatCurrency } from '../../lib/utils';
import {
  ParsedStatementRow,
  StatementImportMode,
  StatementParseResult,
  applyStatementMode,
  buildTransactionsFromImportRows,
  decodeStatementBuffer,
  parseStatementFile,
} from '../../lib/statementImport';
import { CustomSelect } from '../ui/CustomSelect';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_EXTENSIONS = ['.csv', '.ofx', '.qfx', '.txt'];

export interface ImportStatementModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingTransactions: Transaction[];
  existingGroups?: string[];
  onImport: (transactions: Transaction[]) => Promise<boolean | void> | boolean | void;
}

function formatDateBR(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function ImportStatementModal({
  isOpen,
  onClose,
  existingTransactions,
  existingGroups = [],
  onImport,
}: ImportStatementModalProps) {
  const { categories: customCats, accounts: customAccs } = useSettings();

  const [fileName, setFileName] = useState<string>('');
  const [parseResult, setParseResult] = useState<StatementParseResult | null>(null);
  const [rows, setRows] = useState<ParsedStatementRow[]>([]);
  const [mode, setMode] = useState<StatementImportMode>('card_invoice');
  const [defaultAccount, setDefaultAccount] = useState<string>('');
  const [defaultGroup, setDefaultGroup] = useState<string>('');
  const [defaultStatus, setDefaultStatus] = useState<'pending' | 'paid'>('pending');
  const [hideDuplicates, setHideDuplicates] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetState = useCallback(() => {
    setFileName('');
    setParseResult(null);
    setRows([]);
    setMode('card_invoice');
    setDefaultAccount('');
    setDefaultGroup('');
    setDefaultStatus('pending');
    setHideDuplicates(false);
    setIsDragging(false);
    setErrorMsg(null);
    setIsSubmitting(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetState();
    }
  }, [isOpen, resetState]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onClose]);

  const processFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);

      const lower = file.name.toLowerCase();
      const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (!hasAllowedExt) {
        setErrorMsg(
          'Formato não suportado. Envie um arquivo .csv, .ofx, .qfx ou .txt exportado pelo seu banco ou cartão.',
        );
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setErrorMsg('Arquivo muito grande. O tamanho máximo permitido é 5 MB.');
        return;
      }

      if (file.size === 0) {
        setErrorMsg('O arquivo selecionado está vazio.');
        return;
      }

      try {
        const buffer = await file.arrayBuffer();
        const decodedText = decodeStatementBuffer(buffer);
        const result = parseStatementFile(decodedText, {
          categories: customCats,
          existingTransactions,
          fileName: file.name,
        });

        setFileName(file.name);
        setParseResult(result);
        setMode(result.detectedMode);
        setRows(result.rows);
        setHideDuplicates(false);

        if (result.rows.length === 0) {
          setErrorMsg(
            result.warnings[0] ||
              'Não encontramos lançamentos válidos nesse arquivo. Verifique o formato.',
          );
        }
      } catch {
        setErrorMsg('Não foi possível ler o arquivo. Tente exportar novamente em CSV ou OFX.');
      }
    },
    [customCats, existingTransactions],
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleModeChange = (nextMode: StatementImportMode) => {
    setMode(nextMode);
    setRows((prev) =>
      applyStatementMode(prev, nextMode, {
        categories: customCats,
        existingTransactions,
      }),
    );
  };

  const handleToggleRow = (rowId: string) => {
    setRows((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, selected: !row.selected } : row)),
    );
  };

  const handleDescriptionChange = (rowId: string, description: string) => {
    setRows((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, description } : row)),
    );
  };

  const handleCategoryChange = (rowId: string, category: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.rowId === rowId
          ? { ...row, category, categoryAutoDetected: false }
          : row,
      ),
    );
  };

  const handleToggleRowType = (rowId: string) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.rowId !== rowId) return row;
        const nextType = row.type === 'expense' ? 'income' : 'expense';
        return { ...row, type: nextType, explicitType: nextType };
      }),
    );
  };

  const handleSelectNewOnly = () => {
    setRows((prev) => prev.map((row) => ({ ...row, selected: !row.isDuplicate })));
  };

  const handleSelectAll = () => {
    setRows((prev) => prev.map((row) => ({ ...row, selected: true })));
  };

  const handleClearSelection = () => {
    setRows((prev) => prev.map((row) => ({ ...row, selected: false })));
  };

  const visibleRows = useMemo(
    () => (hideDuplicates ? rows.filter((r) => !r.isDuplicate) : rows),
    [rows, hideDuplicates],
  );

  const allVisibleSelected = useMemo(
    () => visibleRows.length > 0 && visibleRows.every((r) => r.selected),
    [visibleRows],
  );

  const handleToggleAllVisible = () => {
    const visibleIds = new Set(visibleRows.map((r) => r.rowId));
    const targetSelected = !allVisibleSelected;
    setRows((prev) =>
      prev.map((row) =>
        visibleIds.has(row.rowId) ? { ...row, selected: targetSelected } : row,
      ),
    );
  };

  const summary = useMemo(() => {
    let selectedCount = 0;
    let expenseCount = 0;
    let incomeCount = 0;
    let expenseTotal = 0;
    let incomeTotal = 0;
    let duplicateCount = 0;
    let selectedDuplicates = 0;

    for (const row of rows) {
      if (row.isDuplicate) duplicateCount += 1;
      if (!row.selected) continue;
      selectedCount += 1;
      if (row.isDuplicate) selectedDuplicates += 1;
      if (row.type === 'income') {
        incomeCount += 1;
        incomeTotal += row.amount;
      } else {
        expenseCount += 1;
        expenseTotal += row.amount;
      }
    }

    return {
      totalRows: rows.length,
      selectedCount,
      expenseCount,
      incomeCount,
      expenseTotal,
      incomeTotal,
      duplicateCount,
      selectedDuplicates,
      newCount: rows.length - duplicateCount,
    };
  }, [rows]);

  const categoryOptions = useMemo(
    () =>
      customCats.map((cat) => ({
        value: cat.id,
        label: cat.label,
        dotColor: cat.color,
      })),
    [customCats],
  );

  const accountOptions = useMemo(
    () => [
      { value: '', label: 'Sem conta padrão', dotColor: '#94a3b8' },
      ...customAccs.map((acc) => ({
        value: acc.id,
        label: acc.label,
        dotColor: acc.color || '#156773',
      })),
    ],
    [customAccs],
  );

  const handleConfirmImport = async () => {
    if (isSubmitting || summary.selectedCount === 0) return;

    const payloads = buildTransactionsFromImportRows(rows, {
      defaultAccount,
      defaultGroup,
      defaultPaid: defaultStatus === 'paid',
    });

    if (payloads.length === 0) {
      setErrorMsg('Selecione ao menos um lançamento válido para importar.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const ok = await onImport(payloads);
      if (ok !== false) {
        onClose();
      } else {
        setErrorMsg(
          'Não foi possível salvar os lançamentos importados. Revise os itens e tente novamente.',
        );
      }
    } catch {
      setErrorMsg('Ocorreu um erro ao salvar os lançamentos importados. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const hasParsedRows = rows.length > 0;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-statement-modal-title"
      onClick={() => !isSubmitting && onClose()}
      className="fixed inset-0 z-999 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs transition-all overflow-y-auto"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.97, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 18 }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        className="relative w-full max-w-5xl bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200/90 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden sm:my-auto flex flex-col max-h-[94dvh] sm:max-h-[90vh]"
      >
        {/* Ocean Teal Header */}
        <div className="px-5 sm:px-6 py-4 bg-linear-to-r from-[#123c47] via-[#156773] to-[#1d858c] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 shadow-xs">
              <FileSpreadsheet className="w-5 h-5 text-teal-100" />
            </span>
            <div className="min-w-0">
              <h2
                id="import-statement-modal-title"
                className="text-base sm:text-lg font-bold tracking-tight leading-tight truncate"
              >
                Importar Extrato ou Fatura
              </h2>
              <p className="text-xs text-white/80 truncate mt-0.5">
                CSV ou OFX/QFX • Categorização automática e proteção contra duplicadas
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Fechar modal de importação"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.ofx,.qfx,.txt,text/csv,application/x-ofx"
          onChange={handleFileInputChange}
          className="hidden"
        />

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Dropzone (initial state) OR Compact File Bar (after load) */}
          {!hasParsedRows ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`group rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-3 ${
                isDragging
                  ? 'border-[#156773] bg-[#156773]/10 dark:border-teal-400 dark:bg-teal-500/10 scale-[0.995]'
                  : 'border-zinc-300 dark:border-[#2e3340] bg-zinc-50/70 dark:bg-[#181b21]/70 hover:border-[#156773]/70 dark:hover:border-teal-500/60 hover:bg-zinc-50 dark:hover:bg-[#1a1e26]'
              }`}
            >
              <div className="w-14 h-14 rounded-2xl bg-[#156773]/12 dark:bg-teal-500/15 border border-[#156773]/25 dark:border-teal-400/25 flex items-center justify-center text-[#156773] dark:text-teal-300 group-hover:scale-105 transition-transform">
                <Upload className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <p className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Arraste seu extrato aqui ou clique para selecionar
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Suporta arquivos <span className="font-semibold">.CSV</span>,{' '}
                  <span className="font-semibold">.OFX</span>,{' '}
                  <span className="font-semibold">.QFX</span> e{' '}
                  <span className="font-semibold">.TXT</span> (até 5 MB • UTF-8 ou ISO-8859-1)
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 max-w-lg">
                {['Nubank', 'Inter', 'Itaú', 'Bradesco', 'C6 Bank', 'Santander', 'Finance-OS'].map(
                  (bank) => (
                    <span
                      key={bank}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#2a2e38] text-zinc-600 dark:text-zinc-300"
                    >
                      {bank}
                    </span>
                  ),
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Loaded File Info & Mode Toggle */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`rounded-2xl border p-3.5 sm:p-4 transition-colors space-y-3.5 ${
                  isDragging
                    ? 'border-[#156773] bg-[#156773]/10 dark:border-teal-400 dark:bg-teal-500/10'
                    : 'bg-zinc-50/80 dark:bg-[#181b21]/90 border-zinc-200/80 dark:border-[#262a35]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider bg-[#156773]/15 dark:bg-teal-500/20 text-[#125560] dark:text-teal-300 border border-[#156773]/25 dark:border-teal-400/25 shrink-0">
                      {parseResult?.format.toUpperCase()}
                    </span>
                    <span
                      className="text-xs sm:text-sm font-bold text-zinc-800 dark:text-zinc-100 truncate"
                      title={fileName}
                    >
                      {fileName}
                    </span>
                    {parseResult?.accountHint && (
                      <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                        {parseResult.accountHint}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      {summary.totalRows} lançamentos
                      {summary.duplicateCount > 0 && (
                        <span className="text-amber-600 dark:text-amber-400 ml-1">
                          ({summary.duplicateCount} duplicada
                          {summary.duplicateCount > 1 ? 's' : ''})
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#2e3340] hover:border-[#156773] dark:hover:border-teal-500 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Trocar arquivo</span>
                    </button>
                  </div>
                </div>

                {/* Mode Toggle: Fatura de Cartão vs Extrato Bancário */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleModeChange('card_invoice')}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      mode === 'card_invoice'
                        ? 'bg-[#156773]/12 dark:bg-teal-500/15 border-[#156773] dark:border-teal-400/70 shadow-xs'
                        : 'bg-white dark:bg-[#13151a] border-zinc-200 dark:border-[#2a2e38] hover:border-zinc-300 dark:hover:border-zinc-600'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        mode === 'card_invoice'
                          ? 'bg-[#156773] text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        Fatura de cartão
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                        Valores positivos são despesas (negativos = estornos/créditos)
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModeChange('bank_statement')}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      mode === 'bank_statement'
                        ? 'bg-[#156773]/12 dark:bg-teal-500/15 border-[#156773] dark:border-teal-400/70 shadow-xs'
                        : 'bg-white dark:bg-[#13151a] border-zinc-200 dark:border-[#2a2e38] hover:border-zinc-300 dark:hover:border-zinc-600'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        mode === 'bank_statement'
                          ? 'bg-[#156773] text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      <Building2 className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        Extrato bancário
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                        Negativos = despesas, positivos = receitas/entradas
                      </div>
                    </div>
                  </button>
                </div>

                {/* Global Defaults Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                      Conta / Cartão padrão
                    </label>
                    <CustomSelect
                      value={defaultAccount}
                      onChange={setDefaultAccount}
                      icon={<Wallet className="w-3.5 h-3.5 text-[#156773] dark:text-teal-400" />}
                      size="sm"
                      className="w-full"
                      menuMinWidth={210}
                      options={accountOptions}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="import-default-folder"
                      className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1"
                    >
                      Pasta opcional
                    </label>
                    <div className="relative">
                      <Folder className="w-3.5 h-3.5 text-violet-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="import-default-folder"
                        type="text"
                        list="import-statement-folders"
                        value={defaultGroup}
                        onChange={(e) => setDefaultGroup(e.target.value)}
                        placeholder="Ex: Fatura Nubank"
                        className="w-full bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] rounded-xl pl-8 pr-7 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none focus:border-[#156773] dark:focus:border-teal-400 transition-colors"
                      />
                      {defaultGroup && (
                        <button
                          type="button"
                          onClick={() => setDefaultGroup('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer p-0.5"
                          title="Limpar pasta"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {existingGroups.length > 0 && (
                        <datalist id="import-statement-folders">
                          {existingGroups.map((grp) => (
                            <option key={grp} value={grp} />
                          ))}
                        </datalist>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                      Status inicial
                    </label>
                    <CustomSelect
                      value={defaultStatus}
                      onChange={(val) => setDefaultStatus(val === 'paid' ? 'paid' : 'pending')}
                      size="sm"
                      className="w-full"
                      menuMinWidth={175}
                      options={[
                        { value: 'pending', label: 'Pendente (padrão)', dotColor: '#f59e0b' },
                        { value: 'paid', label: 'Pago / Recebido', dotColor: '#10b981' },
                      ]}
                    />
                  </div>
                </div>
              </div>

              {/* Quick Selection & Filter Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSelectNewOnly}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#156773]/10 dark:bg-teal-500/15 text-[#125560] dark:text-teal-300 border border-[#156773]/25 dark:border-teal-400/25 hover:bg-[#156773]/20 transition-colors cursor-pointer"
                  >
                    Selecionar novos ({summary.newCount})
                  </button>
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-zinc-100 dark:bg-[#1c2028] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-[#2c303b] hover:bg-zinc-200/70 dark:hover:bg-[#252a35] transition-colors cursor-pointer"
                  >
                    Selecionar todos
                  </button>
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-[#2c303b] hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>

                {summary.duplicateCount > 0 && (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={hideDuplicates}
                      onChange={(e) => setHideDuplicates(e.target.checked)}
                      className="rounded border-amber-400 text-[#156773] focus:ring-[#156773]"
                    />
                    <span>Ocultar duplicadas ({summary.duplicateCount})</span>
                  </label>
                )}
              </div>

              {/* Preview Table (Desktop md+) */}
              <div className="hidden md:block rounded-2xl border border-zinc-200 dark:border-[#262a35] overflow-hidden bg-white dark:bg-[#13151a]">
                <div className="max-h-96 overflow-y-auto custom-scrollbar">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-zinc-100/95 dark:bg-[#181b21] border-b border-zinc-200 dark:border-white/10 sticky top-0 z-10">
                      <tr>
                        <th className="px-3 py-2.5 w-10 text-center">
                          <label className="inline-flex items-center cursor-pointer justify-center">
                            <input
                              type="checkbox"
                              className="sr-only peer"
                              checked={allVisibleSelected}
                              onChange={handleToggleAllVisible}
                            />
                            <div className="w-4 h-4 bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-600 rounded peer-checked:bg-[#156773] peer-checked:border-[#156773] flex items-center justify-center transition-colors">
                              {allVisibleSelected && <Check className="w-2.5 h-2.5 text-white stroke-3" />}
                            </div>
                          </label>
                        </th>
                        <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 w-24">
                          Data
                        </th>
                        <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Descrição
                        </th>
                        <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 w-44">
                          Categoria
                        </th>
                        <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 w-26">
                          Tipo
                        </th>
                        <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-right w-30">
                          Valor
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-zinc-100 dark:divide-white/5 text-xs">
                      {visibleRows.map((row) => (
                        <tr
                          key={row.rowId}
                          className={`transition-colors ${
                            row.isDuplicate
                              ? 'bg-amber-50/60 dark:bg-amber-500/6'
                              : row.selected
                                ? 'bg-white dark:bg-[#13151a] hover:bg-zinc-50/90 dark:hover:bg-[#181c24]'
                                : 'bg-zinc-50/50 dark:bg-[#111318] opacity-60'
                          }`}
                        >
                          <td className="px-3 py-2 text-center">
                            <label className="inline-flex items-center cursor-pointer justify-center">
                              <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={row.selected}
                                onChange={() => handleToggleRow(row.rowId)}
                              />
                              <div className="w-4 h-4 bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-600 rounded peer-checked:bg-[#156773] peer-checked:border-[#156773] flex items-center justify-center transition-colors">
                                {row.selected && <Check className="w-2.5 h-2.5 text-white stroke-3" />}
                              </div>
                            </label>
                          </td>

                          <td className="px-3 py-2 font-mono-numbers text-zinc-600 dark:text-zinc-300 whitespace-nowrap font-medium">
                            {formatDateBR(row.date)}
                          </td>

                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={row.description}
                                onChange={(e) =>
                                  handleDescriptionChange(row.rowId, e.target.value)
                                }
                                className="w-full min-w-0 bg-transparent hover:bg-zinc-100/80 dark:hover:bg-white/5 focus:bg-white dark:focus:bg-[#181b21] border border-transparent focus:border-[#156773] dark:focus:border-teal-400 rounded-lg px-2 py-1 text-xs font-semibold text-zinc-800 dark:text-zinc-100 outline-none transition-colors"
                              />
                              {row.isDuplicate && (
                                <span
                                  title={row.duplicateReason || 'Possível lançamento duplicado'}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0"
                                >
                                  <AlertTriangle className="w-3 h-3" />
                                  Duplicada
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1">
                              <CustomSelect
                                value={row.category}
                                onChange={(val) => handleCategoryChange(row.rowId, val)}
                                size="xs"
                                className="w-full"
                                menuMinWidth={190}
                                options={categoryOptions}
                              />
                              {row.categoryAutoDetected && (
                                <span
                                  title="Categoria detectada automaticamente"
                                  className="text-teal-600 dark:text-teal-400 shrink-0"
                                >
                                  <Sparkles className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => handleToggleRowType(row.rowId)}
                              title="Clique para alternar entre Despesa e Receita"
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                                row.type === 'income'
                                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25 hover:bg-emerald-500/20'
                                  : 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25 hover:bg-rose-500/20'
                              }`}
                            >
                              {row.type === 'income' ? (
                                <>
                                  <ArrowUpRight className="w-3 h-3" />
                                  Receita
                                </>
                              ) : (
                                <>
                                  <ArrowDownLeft className="w-3 h-3" />
                                  Despesa
                                </>
                              )}
                            </button>
                          </td>

                          <td
                            className={`px-3 py-2 text-right font-mono-numbers font-bold whitespace-nowrap ${
                              row.type === 'income'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-zinc-900 dark:text-zinc-100'
                            }`}
                          >
                            {row.type === 'income' ? '+' : ''}
                            {formatCurrency(row.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Preview Cards (Mobile < md) */}
              <div className="md:hidden space-y-2 max-h-80 overflow-y-auto pr-0.5">
                {visibleRows.map((row) => (
                  <div
                    key={row.rowId}
                    className={`rounded-xl border p-3 space-y-2 transition-colors ${
                      row.isDuplicate
                        ? 'bg-amber-50/70 dark:bg-amber-500/8 border-amber-300/70 dark:border-amber-500/30'
                        : row.selected
                          ? 'bg-white dark:bg-[#181b21] border-zinc-200 dark:border-[#2a2e38]'
                          : 'bg-zinc-50 dark:bg-[#13151a] border-zinc-200/60 dark:border-[#232630] opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={row.selected}
                          onChange={() => handleToggleRow(row.rowId)}
                        />
                        <div className="w-4 h-4 bg-white dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-600 rounded peer-checked:bg-[#156773] peer-checked:border-[#156773] flex items-center justify-center shrink-0">
                          {row.selected && <Check className="w-2.5 h-2.5 text-white stroke-3" />}
                        </div>
                        <span className="text-[11px] font-mono-numbers text-zinc-500 dark:text-zinc-400 shrink-0">
                          {formatDateBR(row.date)}
                        </span>
                        {row.isDuplicate && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            Duplicada
                          </span>
                        )}
                      </label>

                      <span
                        className={`text-xs font-mono-numbers font-bold shrink-0 ${
                          row.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {row.type === 'income' ? '+' : ''}
                        {formatCurrency(row.amount)}
                      </span>
                    </div>

                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) => handleDescriptionChange(row.rowId, e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2a2e38] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100 outline-none focus:border-[#156773]"
                    />

                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <CustomSelect
                          value={row.category}
                          onChange={(val) => handleCategoryChange(row.rowId, val)}
                          size="xs"
                          className="w-full"
                          menuMinWidth={180}
                          options={categoryOptions}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleRowType(row.rowId)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border shrink-0 cursor-pointer ${
                          row.type === 'income'
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                            : 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25'
                        }`}
                      >
                        {row.type === 'income' ? 'Receita' : 'Despesa'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer Summary & Primary Action */}
        <div className="px-5 sm:px-6 py-3.5 bg-zinc-50/90 dark:bg-[#161920] border-t border-zinc-200 dark:border-[#242730] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {hasParsedRows ? (
              <>
                <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                  <strong className="text-zinc-900 dark:text-white">{summary.selectedCount}</strong>{' '}
                  de {summary.totalRows} selecionado{summary.selectedCount === 1 ? '' : 's'}
                </span>
                {summary.expenseCount > 0 && (
                  <span className="font-mono-numbers font-bold text-rose-600 dark:text-rose-400">
                    Despesas: {formatCurrency(summary.expenseTotal)}
                  </span>
                )}
                {summary.incomeCount > 0 && (
                  <span className="font-mono-numbers font-bold text-emerald-600 dark:text-emerald-400">
                    Receitas: {formatCurrency(summary.incomeTotal)}
                  </span>
                )}
                {summary.selectedDuplicates > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {summary.selectedDuplicates} duplicada
                    {summary.selectedDuplicates > 1 ? 's' : ''} marcada
                    {summary.selectedDuplicates > 1 ? 's' : ''}
                  </span>
                )}
              </>
            ) : (
              <span className="text-zinc-500 dark:text-zinc-400">
                Selecione um arquivo CSV ou OFX para visualizar os lançamentos antes de importar.
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#252a35] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="button"
              disabled={isSubmitting || summary.selectedCount === 0}
              onClick={handleConfirmImport}
              className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-linear-to-r from-[#125560] to-[#1a7a82] hover:from-[#0f4852] hover:to-[#156773] text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Importando...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    Importar {summary.selectedCount}{' '}
                    {summary.selectedCount === 1 ? 'lançamento' : 'lançamentos'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
}
