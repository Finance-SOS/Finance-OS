import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { AppToastState } from '../../hooks/useAppToast';

interface AppToastProps {
  toast: AppToastState | null;
  onDismiss: () => void;
}

export function AppToast({ toast, onDismiss }: AppToastProps) {
  const effectiveDuration = toast
    ? (toast.durationMs ?? (toast.action ? 5500 : 3000))
    : 3000;

  if (!toast) return null;

  const dotClass =
    toast.type === 'success'
      ? 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]'
      : toast.type === 'error'
        ? 'bg-rose-500 dark:bg-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.9)]'
        : 'bg-sky-500 dark:bg-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.9)]';

  const borderClass =
    toast.type === 'error'
      ? 'border-rose-500/35'
      : 'border-(--border-hairline)';

  const progressToneClass =
    toast.type === 'success'
      ? 'bg-emerald-500'
      : toast.type === 'error'
        ? 'bg-rose-500'
        : 'bg-sky-500';

  const toastNode = (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      className={`fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-50 flex flex-col overflow-hidden rounded-2xl shadow-[0_18px_48px_-14px_rgba(0,0,0,0.32)] border bg-(--surface-card)/95 backdrop-blur-xl text-zinc-900 dark:text-zinc-100 animate-in fade-in slide-in-from-bottom-2 duration-150 ${borderClass}`}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
        <p className="text-xs font-medium flex-1 min-w-0 wrap-break-word pr-1 leading-snug">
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
            className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-(--surface-subtle) hover:bg-(--surface-elevated) border border-(--border-hairline) text-indigo-600 dark:text-indigo-300 transition-colors cursor-pointer shrink-0"
          >
            {toast.action.label}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar notificação"
          className="ml-0.5 opacity-70 hover:opacity-100 transition-opacity bg-(--surface-subtle) border border-(--border-hairline) rounded-full p-1 cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
        </button>
      </div>
      <div className="h-0.5 w-full bg-(--surface-subtle)">
        <div
          key={toast.id ?? `${toast.type}:${toast.message}`}
          className={`h-full ${progressToneClass}`}
          style={{ animation: `progress ${effectiveDuration}ms linear forwards` }}
        />
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(toastNode, document.body);
  }
  return toastNode;
}
