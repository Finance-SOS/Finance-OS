import { motion, AnimatePresence } from 'motion/react';
import { XIcon, CheckCircleIcon, AlertCircleIcon, InfoIcon } from 'lucide-react';
import type { AppToastState } from '../../hooks/useAppToast';

interface AppToastProps {
  toast: AppToastState | null;
  onDismiss: () => void;
}

export function AppToast({ toast, onDismiss }: AppToastProps) {
  const effectiveDuration = toast
    ? (toast.durationMs ?? (toast.action ? 5500 : 3000))
    : 3000;

  const containerToneClass =
    toast?.type === 'success'
      ? 'border-emerald-500/35 text-emerald-950 dark:text-emerald-200'
      : toast?.type === 'error'
        ? 'border-rose-500/35 text-rose-950 dark:text-rose-200'
        : 'border-sky-500/35 text-sky-950 dark:text-sky-200';

  const progressToneClass =
    toast?.type === 'success'
      ? 'bg-emerald-500'
      : toast?.type === 'error'
        ? 'bg-rose-500'
        : 'bg-sky-500';

  const actionButtonToneClass =
    toast?.type === 'success'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 dark:text-emerald-200 border border-emerald-600/20 dark:border-emerald-400/30'
      : toast?.type === 'error'
        ? 'bg-rose-600 hover:bg-rose-700 text-white dark:bg-rose-500/20 dark:hover:bg-rose-500/30 dark:text-rose-200 border border-rose-600/20 dark:border-rose-400/30'
        : 'bg-sky-600 hover:bg-sky-700 text-white dark:bg-sky-500/20 dark:hover:bg-sky-500/30 dark:text-sky-200 border border-sky-600/20 dark:border-sky-400/30';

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
          className={`fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-50 flex flex-col overflow-hidden rounded-xl shadow-lg border bg-white dark:bg-[#13151a] ${containerToneClass}`}
        >
          <div className="flex items-center gap-3 px-4 py-3">
            {toast.type === 'success' ? (
              <CheckCircleIcon className="w-4.5 h-4.5 text-emerald-500 shrink-0" />
            ) : toast.type === 'error' ? (
              <AlertCircleIcon className="w-4.5 h-4.5 text-rose-500 shrink-0" />
            ) : (
              <InfoIcon className="w-4.5 h-4.5 text-sky-500 shrink-0" />
            )}
            <p className="text-xs font-medium flex-1 min-w-0 wrap-break-word pr-1">
              {toast.message}
            </p>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  const actionHandler = toast.action?.onClick;
                  onDismiss();
                  actionHandler?.();
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold tracking-tight transition-colors cursor-pointer shrink-0 ${actionButtonToneClass}`}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Fechar notificação"
              className="ml-0.5 opacity-70 hover:opacity-100 transition-opacity bg-zinc-100 dark:bg-[#1c2028] rounded-md p-1 cursor-pointer shrink-0"
            >
              <XIcon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
            </button>
          </div>
          <div className="h-0.5 w-full bg-zinc-100 dark:bg-[#1f232c]">
            <div
              key={toast.id ?? `${toast.type}:${toast.message}`}
              className={`h-full ${progressToneClass}`}
              style={{ animation: `progress ${effectiveDuration}ms linear forwards` }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
