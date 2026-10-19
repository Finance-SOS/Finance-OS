import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, LogOut, CheckCircle2, Clock } from 'lucide-react';

interface InactivityWarningModalProps {
  isOpen: boolean;
  countdownSeconds: number;
  totalWarningSeconds?: number;
  onExtend: () => void;
  onLogout: () => void;
}

export function InactivityWarningModal({
  isOpen,
  countdownSeconds,
  totalWarningSeconds = 60,
  onExtend,
  onLogout,
}: InactivityWarningModalProps) {
  // Format seconds to mm:ss
  const minutes = Math.floor(countdownSeconds / 60);
  const seconds = countdownSeconds % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  // Percentage for the animated circular/linear progress bar
  const progressPct = Math.min(100, Math.max(0, (countdownSeconds / (totalWarningSeconds || 60)) * 100));

  // Allow pressing Space or Enter to continue session
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onExtend();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onLogout();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onExtend, onLogout]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 dark:bg-black/75"
            onClick={onExtend}
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="relative w-full max-w-md bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 rounded-2xl shadow-2xl z-10 overflow-hidden text-center"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="inactivity-warning-title"
          >
            {/* Warning Icon */}
            <div className="mx-auto w-14 h-14 mb-4 flex items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs">
              <ShieldAlert className="w-7 h-7 stroke-[2.2]" />
            </div>

            {/* Pill Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-black uppercase tracking-wider mb-3">
              <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Regra de Sessão Ativa</span>
            </div>

            {/* Title & Description */}
            <h3
              id="inactivity-warning-title"
              className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2"
            >
              Sua sessão vai expirar em breve
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-zinc-300 mb-6 leading-relaxed">
              Por segurança dos seus dados financeiros, detectamos inatividade. Sua sessão será desconectada automaticamente em:
            </p>

            {/* Countdown Display Card */}
            <div className="bg-amber-500/5 dark:bg-amber-950/20 rounded-2xl p-4 sm:p-5 mb-6 border border-amber-500/30 relative overflow-hidden">
              <div className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-amber-600 dark:text-amber-400 mb-2">
                {timeFormatted}
              </div>
              <div className="text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                segundos restantes para confirmação
              </div>

              {/* Countdown Progress Bar */}
              <div className="w-full h-2 rounded-full bg-slate-200/60 dark:bg-white/10 mt-3 overflow-hidden">
                <div
                  className="h-full bg-linear-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-1000 ease-linear shadow-xs"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onExtend}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl font-black text-xs uppercase tracking-wider text-white bg-linear-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] shadow-lg shadow-indigo-500/30 border-t border-white/40 cursor-pointer transition-all"
              >
                <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                <span>Continuar Conectado</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 active:scale-[0.98] border border-rose-500/20 cursor-pointer transition-all shrink-0"
              >
                <LogOut className="w-4 h-4 stroke-[2.5]" />
                <span>Encerrar Sessão</span>
              </button>
            </div>
            
            <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-3">
              Pressione <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono text-[9px]">Enter</kbd> para manter conectado
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
