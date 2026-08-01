import React, { useState, useEffect } from 'react';
import { Calculator as CalcIcon, X, Copy, History, Trash2, GripHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function CalculatorWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [display, setDisplay] = useState('0');
  const [previous, setPrevious] = useState<string | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const [waitingForNewValue, setWaitingForNewValue] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load from local storage
  useEffect(() => {
    const savedState = localStorage.getItem('calculatorState');
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        setDisplay(parsed.display || '0');
        setPrevious(parsed.previous || null);
        setOperation(parsed.operation || null);
        setWaitingForNewValue(parsed.waitingForNewValue || false);
        setHistory(parsed.history || []);
      } catch (e) {
        console.error("Failed to parse calculator state", e);
      }
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('calculatorState', JSON.stringify({
      display, previous, operation, waitingForNewValue, history
    }));
  }, [display, previous, operation, waitingForNewValue, history]);

  const handleNum = (num: string) => {
    if (waitingForNewValue) {
      setDisplay(num);
      setWaitingForNewValue(false);
    } else {
      setDisplay(display === '0' && num !== '.' ? num : display + num);
    }
  };

  const handleOp = (op: string) => {
    if (operation && previous && !waitingForNewValue) {
      handleEqual(op); 
    } else {
      setPrevious(display);
    }
    setOperation(op);
    setWaitingForNewValue(true);
  };

  const handleEqual = (nextOp?: string) => {
    if (!operation || !previous) return;
    const prev = parseFloat(previous);
    const current = parseFloat(display);
    let result = 0;
    switch(operation) {
      case '+': result = prev + current; break;
      case '-': result = prev - current; break;
      case '*': result = prev * current; break;
      case '/': result = prev / current; break;
    }
    result = Math.round(result * 100000000) / 100000000;
    
    const calculationString = `${prev} ${operation} ${current} = ${result}`;
    setHistory(prevHist => [calculationString, ...prevHist].slice(0, 5));

    setDisplay(result.toString());
    setPrevious(nextOp && typeof nextOp === 'string' ? result.toString() : null);
    setOperation(nextOp && typeof nextOp === 'string' ? nextOp : null);
    setWaitingForNewValue(true);
  };

  const handleClear = () => {
    setDisplay('0');
    setPrevious(null);
    setOperation(null);
    setWaitingForNewValue(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(display);
  };

  // Keyboard support
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      if (/[0-9]/.test(key)) handleNum(key);
      if (key === '.' || key === ',') handleNum('.');
      if (key === '+' || key === '-' || key === '*' || key === '/') handleOp(key);
      if (key === 'Enter' || key === '=') { e.preventDefault(); handleEqual(); }
      if (key === 'Escape' || key === 'Backspace' || key === 'Delete') { e.preventDefault(); handleClear(); }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, display, previous, operation, waitingForNewValue]);

  return (
    <div className="fixed bottom-6 right-6 z-40">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-600 border-none rounded-2xl flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all shadow-xl shadow-indigo-500/30 ring-1 ring-white/20"
        title="Calculadora Financeira"
      >
        <CalcIcon className="w-6 h-6 stroke-[2.2]" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            drag
            dragMomentum={false}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="absolute bottom-16 right-0 mb-2 z-50 w-72 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Drag Handle & Header */}
            <div className="flex justify-between items-center p-4 pb-2.5 cursor-move bg-slate-50/80 dark:bg-zinc-800/50 border-b border-slate-200/60 dark:border-zinc-800">
              <div className="flex items-center gap-2 text-slate-400 dark:text-zinc-500">
                <GripHorizontal className="w-4 h-4" />
                <h3 className="font-extrabold text-xs tracking-tight text-slate-800 dark:text-zinc-100">Calculadora</h3>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setShowHistory(!showHistory)} className={`p-1.5 rounded-lg transition-colors ${showHistory ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400' : 'text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800'}`} title="Histórico">
                  <History className="w-4 h-4" />
                </button>
                <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {showHistory ? (
              <div className="p-4 flex-1 h-[320px] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-[11px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Histórico</h4>
                  <button onClick={() => setHistory([])} className="text-xs font-semibold text-rose-500 flex items-center gap-1 hover:underline">
                    <Trash2 className="w-3 h-3" /> Limpar
                  </button>
                </div>
                {history.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-zinc-500 text-center mt-10 font-semibold">Nenhum cálculo recente</p>
                ) : (
                  <ul className="space-y-2">
                    {history.map((item, i) => (
                      <li key={i} className="text-xs font-semibold font-mono-numbers text-slate-700 dark:text-zinc-300 bg-slate-100/60 dark:bg-zinc-800/50 p-2.5 rounded-xl border border-slate-200/50 dark:border-zinc-700/50">{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <div className="p-5 pt-4">
                <div className="bg-slate-100/80 dark:bg-zinc-950/80 rounded-2xl p-4 mb-4 text-right overflow-hidden border border-slate-200/80 dark:border-zinc-800 shadow-inner relative group">
                  <button onClick={handleCopy} className="absolute top-2 left-2 p-1.5 text-slate-400 hover:text-indigo-600 bg-white dark:bg-zinc-800 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-sm border border-slate-200 dark:border-zinc-700" title="Copiar">
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <div className="text-xs font-semibold text-slate-400 dark:text-zinc-500 h-4 mb-1 font-mono-numbers">{previous} {operation}</div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate tracking-tight font-mono-numbers">{display}</div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <button onClick={handleClear} className="col-span-2 py-2.5 bg-rose-100/80 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl font-extrabold text-xs uppercase hover:bg-rose-200 dark:hover:bg-rose-900/50 transition-colors shadow-sm border border-rose-200/60 dark:border-rose-900/40">C</button>
                  <button onClick={() => handleOp('/')} className="py-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl font-extrabold text-base hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors shadow-sm border border-indigo-100 dark:border-indigo-900/40">÷</button>
                  <button onClick={() => handleOp('*')} className="py-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl font-extrabold text-base hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors shadow-sm border border-indigo-100 dark:border-indigo-900/40">×</button>

                  {[7,8,9].map(n => (
                    <button key={n} onClick={() => handleNum(n.toString())} className="py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 rounded-xl font-extrabold text-base font-mono-numbers hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">{n}</button>
                  ))}
                  <button onClick={() => handleOp('-')} className="py-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl font-extrabold text-base hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors shadow-sm border border-indigo-100 dark:border-indigo-900/40">−</button>

                  {[4,5,6].map(n => (
                    <button key={n} onClick={() => handleNum(n.toString())} className="py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 rounded-xl font-extrabold text-base font-mono-numbers hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">{n}</button>
                  ))}
                  <button onClick={() => handleOp('+')} className="py-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl font-extrabold text-base hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors shadow-sm border border-indigo-100 dark:border-indigo-900/40">+</button>

                  {[1,2,3].map(n => (
                    <button key={n} onClick={() => handleNum(n.toString())} className="py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 rounded-xl font-extrabold text-base font-mono-numbers hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">{n}</button>
                  ))}
                  <button onClick={() => handleEqual()} className="row-span-2 py-2.5 bg-indigo-600 text-white rounded-xl font-extrabold text-lg hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-500/20">=</button>

                  <button onClick={() => handleNum('0')} className="col-span-2 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 rounded-xl font-extrabold text-base font-mono-numbers hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">0</button>
                  <button onClick={() => handleNum('.')} className="py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-700/60 text-slate-800 dark:text-zinc-200 rounded-xl font-extrabold text-base hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">.</button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
