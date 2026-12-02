import { motion, AnimatePresence } from 'motion/react';
import { XIcon, CheckCircleIcon, AlertCircleIcon } from 'lucide-react';
import type { AppToastState } from '../../hooks/useAppToast';

interface AppToastProps {
  toast: AppToastState | null;
  onDismiss: () => void;
}

export function AppToast({ toast, onDismiss }: AppToastProps) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className={`fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-50 flex flex-col overflow-hidden rounded-xl shadow-lg border bg-white dark:bg-[#13151a] ${
            toast.type === 'success'
              ? 'border-emerald-500/35 text-emerald-950 dark:text-emerald-200'
              : 'border-rose-500/35 text-rose-950 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-3 px-4 py-3">
            {toast.type === 'success' ? (
              <CheckCircleIcon className="w-4.5 h-4.5 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircleIcon className="w-4.5 h-4.5 text-rose-500 shrink-0" />
            )}
            <p className="text-xs font-medium flex-1 min-w-0 wrap-break-word sm:truncate pr-1">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Fechar notificação"
              className="ml-1 opacity-70 hover:opacity-100 transition-opacity bg-zinc-100 dark:bg-[#1c2028] rounded-md p-1 cursor-pointer shrink-0"
            >
              <XIcon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
            </button>
          </div>
          <div className="h-0.5 w-full bg-zinc-100 dark:bg-[#1f232c]">
            <div
              className={`h-full ${toast.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`}
              style={{ animation: 'progress 3s linear forwards' }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
