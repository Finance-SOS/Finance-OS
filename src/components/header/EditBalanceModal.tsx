import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Landmark, X, Check, RotateCcw, Info, Lock, RefreshCw } from 'lucide-react';
import { formatCurrency, getCurrencySymbol } from '../../lib/utils';
import type { CashBalanceMode } from '../../lib/settings/types';

export function parseSignedBalanceInput(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .replace(/r\$|\$|€|£|\s+/gi, '');
  if (!cleaned) return null;

  const isNegative = cleaned.startsWith('-');
  const unsigned = cleaned.replace(/^[+-]/, '');
  if (!unsigned) return null;

  let normalized = unsigned;
  if (unsigned.includes(',') && unsigned.includes('.')) {
    const lastComma = unsigned.lastIndexOf(',');
    const lastDot = unsigned.lastIndexOf('.');
    if (lastComma > lastDot) {
      normalized = unsigned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = unsigned.replace(/,/g, '');
    }
  } else if (unsigned.includes(',')) {
    const parts = unsigned.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = unsigned.replace(',', '.');
    } else {
      normalized = unsigned.replace(/,/g, '');
    }
  } else if (unsigned.includes('.')) {
    const parts = unsigned.split('.');
    if (
      parts.length > 2 ||
      (parts.length === 2 &&
        parts[1].length === 3 &&
        /^\d+$/.test(parts[0]) &&
        Number(parts[0]) >= 1)
    ) {
      normalized = unsigned.replace(/\./g, '');
    }
  }

  if (!/^\d+(?:\.\d+)?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  const signed = isNegative ? -parsed : parsed;
  if (Math.abs(signed) > 999_999_999.99) return null;
  return Number(signed.toFixed(2));
}

function formatInputInitialValue(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toFixed(2).replace('.', ',');
}

export interface SaveBalancePayload {
  mode: CashBalanceMode;
  manualBalance: number;
  adjustment: number;
  targetBalance: number;
}

export interface EditBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  calculatedCashBalance: number;
  currentCashBalance: number;
  currentAdjustment: number;
  currentMode: CashBalanceMode;
  onSaveBalance: (payload: SaveBalancePayload) => void;
}

export function EditBalanceModal({
  isOpen,
  onClose,
  calculatedCashBalance,
  currentCashBalance,
  currentAdjustment,
  currentMode,
  onSaveBalance,
}: EditBalanceModalProps) {
  const [mode, setMode] = useState<CashBalanceMode>(currentMode === 'manual' ? 'manual' : 'manual');
  const [rawValue, setRawValue] = useState(() => formatInputInitialValue(currentCashBalance));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  const currencySymbol = getCurrencySymbol();

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;
    // Ao abrir para editar o saldo, pré-seleciona Manual (fixo) para que o valor não mude sozinho
    setMode(currentMode === 'auto' && currentAdjustment !== 0 ? 'auto' : 'manual');
    setRawValue(formatInputInitialValue(currentCashBalance));
    setErrorMsg(null);
    const timer = setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 50);
    return () => clearTimeout(timer);
  }, [isOpen, currentCashBalance, currentMode, currentAdjustment]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parsedTarget = parseSignedBalanceInput(rawValue);
  const previewAdjustment =
    parsedTarget !== null ? Number((parsedTarget - calculatedCashBalance).toFixed(2)) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedTarget === null) {
      setErrorMsg('Informe um valor numérico válido (ex.: 1.500,00 ou -200,00).');
      return;
    }
    if (mode === 'manual') {
      onSaveBalance({
        mode: 'manual',
        manualBalance: parsedTarget,
        adjustment: 0,
        targetBalance: parsedTarget,
      });
      onClose();
      return;
    }

    const nextAdj = Number((parsedTarget - calculatedCashBalance).toFixed(2));
    if (Math.abs(nextAdj) > 999_999_999.99) {
      setErrorMsg('O ajuste calculado excede o limite permitido.');
      return;
    }
    onSaveBalance({
      mode: 'auto',
      manualBalance: parsedTarget,
      adjustment: nextAdj,
      targetBalance: parsedTarget,
    });
    onClose();
  };

  const handleResetAutomatic = () => {
    onSaveBalance({
      mode: 'auto',
      manualBalance: calculatedCashBalance,
      adjustment: 0,
      targetBalance: calculatedCashBalance,
    });
    onClose();
  };

  const isCustomized = currentMode === 'manual' || currentAdjustment !== 0;

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-balance-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-70 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-(--surface-card) border-t sm:border border-(--border-hairline) rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden pb-safe animate-in fade-in zoom-in-95 slide-in-from-bottom-2"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-(--border-hairline) flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 flex items-center justify-center shrink-0">
              <Landmark className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3
                id="edit-balance-modal-title"
                className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate"
              >
                Saldo Atual (Caixa)
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                Escolha entre saldo manual fixo ou cálculo automático
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-(--surface-subtle) transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Mode Selector: Manual (Fixo) vs Automático */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('manual')}
              aria-pressed={mode === 'manual'}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                mode === 'manual'
                  ? 'bg-indigo-500/10 border-indigo-500 text-zinc-900 dark:text-white'
                  : 'bg-(--surface-subtle) border-(--border-hairline) text-zinc-600 dark:text-zinc-300 hover:border-(--border-strong)'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>Manual (fixo)</span>
              </div>
              <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 mt-1 leading-snug">
                Só muda quando você editar; ignora variações automáticas.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('auto');
                setRawValue(formatInputInitialValue(calculatedCashBalance));
              }}
              aria-pressed={mode === 'auto'}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                mode === 'auto'
                  ? 'bg-indigo-500/10 border-indigo-500 text-zinc-900 dark:text-white'
                  : 'bg-(--surface-subtle) border-(--border-hairline) text-zinc-600 dark:text-zinc-300 hover:border-(--border-strong)'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <RefreshCw className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Automático</span>
              </div>
              <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 mt-1 leading-snug">
                Soma receitas recebidas e subtrai faturas pagas.
              </p>
            </button>
          </div>

          {/* Current breakdown */}
          <div className="rounded-xl p-3 bg-(--surface-subtle) border border-(--border-hairline) space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">Calculado pelos lançamentos:</span>
              <span className="font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100">
                {formatCurrency(calculatedCashBalance)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">Modo atual:</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {currentMode === 'manual' ? 'Manual (fixo)' : 'Automático'}
              </span>
            </div>
          </div>

          {/* Desired balance input */}
          <div>
            <label
              htmlFor="edit-balance-input"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5"
            >
              {mode === 'manual' ? 'Saldo real atual da sua conta' : 'Saldo inicial / desejado'}
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-sm font-bold text-zinc-400 dark:text-zinc-500 pointer-events-none">
                {currencySymbol}
              </span>
              <input
                ref={inputRef}
                id="edit-balance-input"
                type="text"
                inputMode="decimal"
                value={rawValue}
                onChange={(e) => {
                  setRawValue(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="0,00"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-(--surface-subtle) border border-(--border-hairline) text-lg font-bold font-mono-numbers text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                autoComplete="off"
              />
            </div>
            {errorMsg && (
              <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
            )}
          </div>

          {/* Explanation */}
          <div className="rounded-xl p-3 bg-(--surface-subtle) border border-(--border-hairline) text-[11.5px] text-zinc-600 dark:text-zinc-300 flex items-start gap-2 leading-relaxed">
            <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              {mode === 'manual' ? (
                <span>
                  No modo <strong>Manual (fixo)</strong>, o Caixa permanecerá exatamente em{' '}
                  <strong className="font-mono-numbers text-zinc-900 dark:text-white">
                    {parsedTarget !== null ? formatCurrency(parsedTarget) : '—'}
                  </strong>{' '}
                  e <strong>não mudará sozinho</strong> ao pagar faturas ou vencer receitas.
                </span>
              ) : previewAdjustment !== null && previewAdjustment !== 0 ? (
                <span>
                  No modo <strong>Automático</strong>, será aplicado um ajuste de{' '}
                  <strong className="font-mono-numbers">
                    {previewAdjustment >= 0 ? '+' : ''}
                    {formatCurrency(previewAdjustment)}
                  </strong>{' '}
                  e novas receitas/pagamentos atualizarão o caixa automaticamente.
                </span>
              ) : (
                <span>
                  No modo <strong>Automático</strong>, o caixa acompanha em tempo real suas receitas recebidas e faturas pagas.
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-(--border-hairline)">
            {isCustomized ? (
              <button
                type="button"
                onClick={handleResetAutomatic}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-(--surface-subtle) transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Voltar ao automático</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-(--surface-subtle) transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Salvar saldo</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }
  return content;
}
