import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Landmark, X, Check, RotateCcw, Info } from 'lucide-react';
import { formatCurrency, getCurrencySymbol } from '../../lib/utils';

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
      // PT-BR: 1.250,50
      normalized = unsigned.replace(/\./g, '').replace(',', '.');
    } else {
      // EN-US: 1,250.50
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
    // PT-BR milhar sem centavos (ex.: "1.500", "12.000", "1.250.000") vs decimal (ex.: "1.5", "0.500")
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

export interface EditBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  calculatedCashBalance: number;
  currentCashBalance: number;
  currentAdjustment: number;
  onSaveAdjustment: (newAdjustment: number, targetBalance: number) => void;
}

export function EditBalanceModal({
  isOpen,
  onClose,
  calculatedCashBalance,
  currentCashBalance,
  currentAdjustment,
  onSaveAdjustment,
}: EditBalanceModalProps) {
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
    setRawValue(formatInputInitialValue(currentCashBalance));
    setErrorMsg(null);
    const timer = setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 50);
    return () => clearTimeout(timer);
  }, [isOpen, currentCashBalance]);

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
    const nextAdj = Number((parsedTarget - calculatedCashBalance).toFixed(2));
    if (Math.abs(nextAdj) > 999_999_999.99) {
      setErrorMsg('O ajuste calculado excede o limite permitido.');
      return;
    }
    onSaveAdjustment(nextAdj, parsedTarget);
    onClose();
  };

  const handleResetAutomatic = () => {
    onSaveAdjustment(0, calculatedCashBalance);
    onClose();
  };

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
        className="w-full sm:max-w-md bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden pb-safe animate-in fade-in zoom-in-95 slide-in-from-bottom-2"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-[#242730] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 flex items-center justify-center shrink-0">
              <Landmark className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3
                id="edit-balance-modal-title"
                className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate"
              >
                Editar Saldo Atual (Caixa)
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                Ajuste para refletir o saldo real da sua conta hoje
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Current breakdown */}
          <div className="rounded-xl p-3 bg-zinc-50 dark:bg-[#181b22] border border-zinc-200/80 dark:border-[#262a35] space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">Calculado pelos lançamentos:</span>
              <span className="font-semibold font-mono-numbers text-zinc-900 dark:text-zinc-100">
                {formatCurrency(calculatedCashBalance)}
              </span>
            </div>
            {currentAdjustment !== 0 && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-500 dark:text-zinc-400">Ajuste manual atual:</span>
                <span
                  className={`font-semibold font-mono-numbers ${
                    currentAdjustment >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {currentAdjustment >= 0 ? '+' : ''}
                  {formatCurrency(currentAdjustment)}
                </span>
              </div>
            )}
          </div>

          {/* Desired balance input */}
          <div>
            <label
              htmlFor="edit-balance-input"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5"
            >
              Qual é o seu saldo atual real?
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
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-zinc-50 dark:bg-[#181b22] border border-zinc-200 dark:border-[#2f333e] text-lg font-bold font-mono-numbers text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                autoComplete="off"
              />
            </div>
            {errorMsg && (
              <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
            )}
          </div>

          {/* Live adjustment explanation */}
          <div className="rounded-xl p-3 bg-indigo-500/8 dark:bg-indigo-950/35 border border-indigo-500/20 text-[11.5px] text-zinc-600 dark:text-zinc-300 flex items-start gap-2 leading-relaxed">
            <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div>
              {previewAdjustment !== null ? (
                previewAdjustment === 0 ? (
                  <span>O valor informado coincide exatamente com o saldo calculado (sem ajuste manual).</span>
                ) : (
                  <span>
                    Será aplicado um ajuste de{' '}
                    <strong
                      className={`font-mono-numbers ${
                        previewAdjustment >= 0
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {previewAdjustment >= 0 ? '+' : ''}
                      {formatCurrency(previewAdjustment)}
                    </strong>
                    . Novas receitas recebidas e faturas pagas continuarão atualizando seu caixa automaticamente.
                  </span>
                )
              ) : (
                <span>Digite o saldo desejado (aceita valores negativos, ex.: -150,00).</span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-[#242730]">
            {currentAdjustment !== 0 ? (
              <button
                type="button"
                onClick={handleResetAutomatic}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar automático</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/8 transition-colors cursor-pointer"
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
