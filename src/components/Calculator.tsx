import { useState, useEffect, useRef } from 'react';
import { Calculator as CalcIcon, X, Copy, Check, Delete, History, Trash2, GripHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CalculatorState {
  display: string;
  previous: string | null;
  operation: string | null;
  waitingForNewValue: boolean;
  history: string[];
}

function loadCalculatorState(): CalculatorState {
  const defaults: CalculatorState = {
    display: '0',
    previous: null,
    operation: null,
    waitingForNewValue: false,
    history: [],
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const saved = localStorage.getItem('calculatorState');
    if (!saved) return defaults;
    const parsed = JSON.parse(saved) as Partial<CalculatorState>;
    return {
      display: typeof parsed.display === 'string' ? parsed.display : '0',
      previous: typeof parsed.previous === 'string' ? parsed.previous : null,
      operation: typeof parsed.operation === 'string' ? parsed.operation : null,
      waitingForNewValue: Boolean(parsed.waitingForNewValue),
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 5) : [],
    };
  } catch {
    return defaults;
  }
}

interface CalculatorWidgetProps {
  isOpen?: boolean;
  onClose?: () => void;
  hideFab?: boolean;
}

export function CalculatorWidget({
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  hideFab = false,
}: CalculatorWidgetProps = {}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const closeWidget = () => {
    if (controlledOnClose) controlledOnClose();
    setInternalIsOpen(false);
  };

  const [initialState] = useState<CalculatorState>(() => loadCalculatorState());
  const [copied, setCopied] = useState(false);
  const [display, setDisplay] = useState(initialState.display);
  const [previous, setPrevious] = useState<string | null>(initialState.previous);
  const [operation, setOperation] = useState<string | null>(initialState.operation);
  const [waitingForNewValue, setWaitingForNewValue] = useState(initialState.waitingForNewValue);
  const [history, setHistory] = useState<string[]>(initialState.history);
  const [showHistory, setShowHistory] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        'calculatorState',
        JSON.stringify({ display, previous, operation, waitingForNewValue, history })
      );
    } catch {
      // ignore quota errors
    }
  }, [display, previous, operation, waitingForNewValue, history]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleNum = (num: string) => {
    if (display === 'Erro') {
      setDisplay(num === '.' ? '0.' : num);
      setWaitingForNewValue(false);
      return;
    }
    if (waitingForNewValue) {
      setDisplay(num === '.' ? '0.' : num);
      setWaitingForNewValue(false);
    } else {
      if (num === '.' && display.includes('.')) return;
      setDisplay(display === '0' && num !== '.' ? num : display + num);
    }
  };

  const handleBackspace = () => {
    if (waitingForNewValue || display === 'Erro') {
      setDisplay('0');
      setWaitingForNewValue(false);
      return;
    }
    setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
  };

  const handleClear = () => {
    setDisplay('0');
    setPrevious(null);
    setOperation(null);
    setWaitingForNewValue(false);
  };

  const handleEqual = (nextOp?: string): boolean => {
    if (!operation || !previous) return false;
    const prev = parseFloat(previous);
    const current = parseFloat(display);
    if (operation === '/' && current === 0) {
      setDisplay('Erro');
      setPrevious(null);
      setOperation(null);
      setWaitingForNewValue(true);
      return false;
    }
    let result = 0;
    switch (operation) {
      case '+': result = prev + current; break;
      case '-': result = prev - current; break;
      case '*': result = prev * current; break;
      case '/': result = prev / current; break;
    }
    if (Number.isFinite(result) && Math.abs(result) < 1e15) {
      result = Math.round(result * 100000000) / 100000000;
    }
    if (!Number.isFinite(result)) {
      setDisplay('Erro');
      setPrevious(null);
      setOperation(null);
      setWaitingForNewValue(true);
      return false;
    }

    const calculationString = `${prev} ${operation} ${current} = ${result}`;
    setHistory((prevHist) => [calculationString, ...prevHist].slice(0, 5));

    setDisplay(result.toString());
    setPrevious(nextOp && typeof nextOp === 'string' ? result.toString() : null);
    setOperation(nextOp && typeof nextOp === 'string' ? nextOp : null);
    setWaitingForNewValue(true);
    return true;
  };

  const handleOp = (op: string) => {
    if (display === 'Erro') {
      handleClear();
      return;
    }
    if (operation && previous && !waitingForNewValue) {
      handleEqual(op);
      return;
    }
    setPrevious(display);
    setOperation(op);
    setWaitingForNewValue(true);
  };

  useEffect(() => {
    const handleToggle = () => setInternalIsOpen((prev) => !prev);
    window.addEventListener('toggle-calculator', handleToggle);
    return () => window.removeEventListener('toggle-calculator', handleToggle);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(display);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked or unavailable
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isTyping =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          (activeEl as HTMLElement).isContentEditable);
      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key;
      if (/^[0-9]$/.test(key)) { e.preventDefault(); handleNum(key); }
      else if (key === '.' || key === ',') { e.preventDefault(); handleNum('.'); }
      else if (key === '+' || key === '-' || key === '*' || key === '/') { e.preventDefault(); handleOp(key); }
      else if (key === 'Enter' || key === '=') { e.preventDefault(); handleEqual(); }
      else if (key === 'Backspace') { e.preventDefault(); handleBackspace(); }
      else if (key === 'Delete') { e.preventDefault(); handleClear(); }
      else if (key === 'Escape') { e.preventDefault(); closeWidget(); }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, display, previous, operation, waitingForNewValue]);

  return (
    <>
      {!hideFab && (
        <div className="hidden lg:block fixed bottom-6 right-6 z-40">
          <button
            type="button"
            onClick={() => setInternalIsOpen(!internalIsOpen)}
            aria-label="Abrir Calculadora"
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors shadow-md cursor-pointer border ${
              isOpen
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                : 'bg-white dark:bg-[#161920] text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-[#2a2d37] hover:bg-zinc-50 dark:hover:bg-[#1e222b]'
            }`}
            title="Calculadora"
          >
            <CalcIcon className="w-4.5 h-4.5 stroke-2" />
          </button>
        </div>
      )}

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 pointer-events-none flex items-end sm:items-center lg:items-end justify-center lg:justify-end p-0 sm:p-4 lg:p-6 lg:pb-20">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeWidget}
              className="absolute inset-0 bg-zinc-900/40 dark:bg-black/65 backdrop-blur-xs pointer-events-auto lg:hidden"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="calculator-widget-title"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              transition={{ type: 'spring', damping: 28, stiffness: 360 }}
              className="pointer-events-auto relative z-50 w-full sm:w-80 lg:w-74 bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] shadow-2xl rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col pb-safe"
            >
              <div className="flex justify-between items-center p-4 pb-3 bg-zinc-50 dark:bg-[#181b21] border-b border-zinc-200 dark:border-[#242730]">
                <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                  <GripHorizontal className="hidden lg:block w-4 h-4" />
                  <CalcIcon className="lg:hidden w-4 h-4 text-indigo-500" />
                  <h3 id="calculator-widget-title" className="font-semibold text-xs tracking-tight text-zinc-900 dark:text-zinc-100">
                    Calculadora Rápida
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowHistory(!showHistory)}
                    aria-label="Alternar histórico da calculadora"
                    className={`p-1.5 rounded-lg transition-all cursor-pointer border ${
                      showHistory
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800'
                        : 'bg-white dark:bg-[#1c2028] border-zinc-200 dark:border-[#2f333e] text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#262a35]'
                    }`}
                    title="Histórico"
                  >
                    <History className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={closeWidget}
                    className="bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#262a35] p-1.5 rounded-lg transition-all cursor-pointer"
                    aria-label="Fechar calculadora"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showHistory ? (
                <div className="p-4 flex-1 h-80 overflow-y-auto">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">
                      Histórico
                    </h4>
                    <button
                      type="button"
                      onClick={() => setHistory([])}
                      className="text-xs font-bold text-rose-500 flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Limpar
                    </button>
                  </div>
                  {history.length === 0 ? (
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 text-center mt-10 font-bold">
                      Nenhum cálculo recente
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {history.map((item, i) => (
                        <li
                          key={i}
                          className="text-xs font-semibold font-mono-numbers text-zinc-800 dark:text-zinc-200 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-[#2f333e] p-2.5 rounded-xl"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="p-4 sm:p-5 pt-4">
                  <div className="bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] rounded-2xl p-4 mb-3.5 text-right overflow-hidden shadow-inner relative group">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="absolute top-2.5 left-2.5 px-2 py-1 flex items-center gap-1 text-[10px] font-bold text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] rounded-lg opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity cursor-pointer"
                      title="Copiar resultado"
                      aria-label="Copiar resultado"
                    >
                      {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? 'Copiado' : 'Copiar'}</span>
                    </button>
                    <div className="text-xs font-bold text-zinc-400 dark:text-zinc-400 h-4 mb-1 font-mono-numbers">
                      {previous} {operation}
                    </div>
                    <div className="text-2xl sm:text-3xl lg:text-2xl font-bold text-zinc-900 dark:text-white truncate tracking-tight font-mono-numbers">
                      {display}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <button type="button" onClick={handleClear} className="py-3 lg:py-2.5 bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 rounded-xl font-semibold text-xs uppercase hover:bg-rose-500/30 active:scale-95 transition-all shadow-xs cursor-pointer">C</button>
                    <button type="button" onClick={handleBackspace} aria-label="Apagar último dígito" className="py-3 lg:py-2.5 flex items-center justify-center bg-zinc-100 dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#262a35] active:scale-95 rounded-xl font-semibold text-sm transition-all shadow-xs cursor-pointer" title="Apagar último dígito">
                      <Delete className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => handleOp('/')} aria-label="Dividir" className="py-3 lg:py-2.5 bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2f333e] text-indigo-600 dark:text-indigo-400 hover:bg-zinc-50 dark:hover:bg-[#222630] active:scale-95 rounded-xl font-semibold text-base transition-all shadow-xs cursor-pointer">÷</button>
                    <button type="button" onClick={() => handleOp('*')} aria-label="Multiplicar" className="py-3 lg:py-2.5 bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2f333e] text-indigo-600 dark:text-indigo-400 hover:bg-zinc-50 dark:hover:bg-[#222630] active:scale-95 rounded-xl font-semibold text-base transition-all shadow-xs cursor-pointer">×</button>

                    {[7, 8, 9].map((n) => (
                      <button type="button" key={n} onClick={() => handleNum(n.toString())} className="py-3 lg:py-2.5 bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2f333e] text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-[#222630] active:scale-95 rounded-xl font-bold text-base font-mono-numbers transition-all shadow-xs cursor-pointer">{n}</button>
                    ))}
                    <button type="button" onClick={() => handleOp('-')} aria-label="Subtrair" className="py-3 lg:py-2.5 bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2f333e] text-indigo-600 dark:text-indigo-400 hover:bg-zinc-50 dark:hover:bg-[#222630] active:scale-95 rounded-xl font-semibold text-base transition-all shadow-xs cursor-pointer">−</button>

                    {[4, 5, 6].map((n) => (
                      <button type="button" key={n} onClick={() => handleNum(n.toString())} className="py-3 lg:py-2.5 bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2f333e] text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-[#222630] active:scale-95 rounded-xl font-bold text-base font-mono-numbers transition-all shadow-xs cursor-pointer">{n}</button>
                    ))}
                    <button type="button" onClick={() => handleOp('+')} aria-label="Somar" className="py-3 lg:py-2.5 bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2f333e] text-indigo-600 dark:text-indigo-400 hover:bg-zinc-50 dark:hover:bg-[#222630] active:scale-95 rounded-xl font-semibold text-base transition-all shadow-xs cursor-pointer">+</button>

                    {[1, 2, 3].map((n) => (
                      <button type="button" key={n} onClick={() => handleNum(n.toString())} className="py-3 lg:py-2.5 bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2f333e] text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-[#222630] active:scale-95 rounded-xl font-bold text-base font-mono-numbers transition-all shadow-xs cursor-pointer">{n}</button>
                    ))}
                    <button type="button" onClick={() => handleEqual()} aria-label="Igual" className="row-span-2 py-3 lg:py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95 rounded-xl font-semibold text-lg transition-colors cursor-pointer">=</button>

                    <button type="button" onClick={() => handleNum('0')} className="col-span-2 py-3 lg:py-2.5 bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2f333e] text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-[#222630] active:scale-95 rounded-xl font-bold text-base font-mono-numbers transition-all shadow-xs cursor-pointer">0</button>
                    <button type="button" onClick={() => handleNum('.')} aria-label="Ponto decimal" className="py-3 lg:py-2.5 bg-white dark:bg-[#181b21] border border-zinc-200 dark:border-[#2f333e] text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-[#222630] active:scale-95 rounded-xl font-semibold text-base transition-all shadow-xs cursor-pointer">.</button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
