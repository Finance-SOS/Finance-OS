import React, { useState } from 'react';
import { Calculator as CalcIcon, X } from 'lucide-react';

export function CalculatorWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [display, setDisplay] = useState('0');
  const [previous, setPrevious] = useState<string | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const [waitingForNewValue, setWaitingForNewValue] = useState(false);

  const handleNum = (num: string) => {
    if (waitingForNewValue) {
      setDisplay(num);
      setWaitingForNewValue(false);
    } else {
      setDisplay(display === '0' ? num : display + num);
    }
  };

  const handleOp = (op: string) => {
    if (operation && previous && !waitingForNewValue) {
      handleEqual();
    } else {
      setPrevious(display);
    }
    setOperation(op);
    setWaitingForNewValue(true);
  };

  const handleEqual = () => {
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
    // Limit precision to avoid float math issues like 0.1+0.2=0.300000000004
    result = Math.round(result * 100000000) / 100000000;
    setDisplay(result.toString());
    setPrevious(null);
    setOperation(null);
    setWaitingForNewValue(true);
  };

  const handleClear = () => {
    setDisplay('0');
    setPrevious(null);
    setOperation(null);
    setWaitingForNewValue(false);
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-indigo-100 hover:text-indigo-600 dark:hover:bg-indigo-900/30 dark:hover:text-indigo-400 transition-colors shadow-sm"
        title="Calculadora"
      >
        <CalcIcon className="w-5 h-5" />
      </button>

      {isOpen && (
        <div className="absolute top-14 right-0 z-50 w-72 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl p-5 animate-in fade-in slide-in-from-top-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-zinc-800 dark:text-zinc-100">Calculadora</h3>
            <button onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-zinc-100 dark:bg-zinc-950 rounded-2xl p-4 mb-4 text-right overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-inner">
            <div className="text-xs font-medium text-zinc-400 h-4 mb-1">{previous} {operation}</div>
            <div className="text-3xl font-bold text-zinc-800 dark:text-white truncate tracking-tight">{display}</div>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            <button onClick={handleClear} className="col-span-2 py-3 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-xl font-bold hover:bg-rose-200 dark:hover:bg-rose-900/50 transition-colors shadow-sm">C</button>
            <button onClick={() => handleOp('/')} className="py-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl font-bold text-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors shadow-sm">÷</button>
            <button onClick={() => handleOp('*')} className="py-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl font-bold text-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors shadow-sm">×</button>

            {[7,8,9].map(n => (
              <button key={n} onClick={() => handleNum(n.toString())} className="py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl font-bold text-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">{n}</button>
            ))}
            <button onClick={() => handleOp('-')} className="py-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl font-bold text-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors shadow-sm">−</button>

            {[4,5,6].map(n => (
              <button key={n} onClick={() => handleNum(n.toString())} className="py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl font-bold text-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">{n}</button>
            ))}
            <button onClick={() => handleOp('+')} className="py-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl font-bold text-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors shadow-sm">+</button>

            {[1,2,3].map(n => (
              <button key={n} onClick={() => handleNum(n.toString())} className="py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl font-bold text-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">{n}</button>
            ))}
            <button onClick={handleEqual} className="row-span-2 py-3 bg-indigo-600 text-white rounded-xl font-bold text-xl hover:bg-indigo-700 transition-colors shadow-sm">=</button>

            <button onClick={() => handleNum('0')} className="col-span-2 py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl font-bold text-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">0</button>
            <button onClick={() => handleNum('.')} className="py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl font-bold text-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm">.</button>
          </div>
        </div>
      )}
    </div>
  );
}
