import { useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Paperclip, ExternalLink, Loader2 } from 'lucide-react';
import { Transaction } from '../../types';
import { SortConfig } from '../../hooks/useTransactionTableState';
import {
  isSafeRasterDataImage,
  getSafeExternalUrl,
  openSafeImagePreview,
} from '../../lib/safeLinks';

export const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => ({
  value: i + 1,
  label: `Dia ${String(i + 1).padStart(2, '0')}`,
}));

const deferredAttachmentCache = new Map<string, string>();

async function fetchDeferredAttachment(txId: string, txType: 'expense' | 'income'): Promise<string | null> {
  const cleanId = txId.split('__')[0];
  const cacheKey = `${txType}:${cleanId}`;
  const cached = deferredAttachmentCache.get(cacheKey);
  if (cached) return cached;

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token || !cleanId) return null;

  const basePath = txType === 'income' ? '/api/incomes' : '/api/transactions';
  const res = await fetch(`${basePath}/${encodeURIComponent(cleanId)}?includeAttachment=1`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { attachment?: string } | null;
  if (data?.attachment && isSafeRasterDataImage(data.attachment)) {
    deferredAttachmentCache.set(cacheKey, data.attachment);
    return data.attachment;
  }
  return null;
}

interface SortIconProps {
  columnKey: keyof Transaction;
  sortConfig: SortConfig | null;
  accent?: 'indigo' | 'emerald';
}

export function SortIcon({ columnKey, sortConfig, accent = 'indigo' }: SortIconProps) {
  if (!sortConfig || sortConfig.key !== columnKey) {
    return (
      <ArrowUpDown className="w-3.5 h-3.5 ml-1.5 inline-block opacity-40 group-hover:opacity-100 transition-opacity text-zinc-400" />
    );
  }
  const colorClass =
    accent === 'emerald'
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-indigo-600 dark:text-indigo-400';

  return sortConfig.direction === 'asc' ? (
    <ArrowUp className={`w-3.5 h-3.5 ml-1.5 inline-block ${colorClass}`} />
  ) : (
    <ArrowDown className={`w-3.5 h-3.5 ml-1.5 inline-block ${colorClass}`} />
  );
}

interface AttachmentBadgeProps {
  attachment: string;
  variant: 'mobile' | 'expense-desktop' | 'income-desktop';
  txId?: string;
  txType?: 'expense' | 'income';
}

export function AttachmentBadge({
  attachment,
  variant,
  txId,
  txType = 'expense',
}: AttachmentBadgeProps) {
  const [loading, setLoading] = useState(false);
  const isDeferred = attachment === '__deferred__';
  const isSafeImg = isDeferred || isSafeRasterDataImage(attachment);
  const safeUrl = !isSafeImg ? getSafeExternalUrl(attachment) : null;

  const handleOpenImage = async () => {
    if (!isDeferred) {
      openSafeImagePreview(attachment);
      return;
    }
    if (!txId || loading) return;
    setLoading(true);
    try {
      const fullDataUri = await fetchDeferredAttachment(txId, txType);
      if (fullDataUri) {
        openSafeImagePreview(fullDataUri);
      }
    } finally {
      setLoading(false);
    }
  };

  if (variant === 'mobile') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold max-w-44 truncate">
        {isSafeImg ? (
          <button
            type="button"
            disabled={loading}
            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer disabled:opacity-60"
            onClick={() => void handleOpenImage()}
          >
            {loading ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Paperclip className="w-2.5 h-2.5" />}
            Comprovante
          </button>
        ) : safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400"
          >
            <ExternalLink className="w-2.5 h-2.5" /> Anexo
          </a>
        ) : (
          <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400 truncate">
            <Paperclip className="w-2.5 h-2.5 shrink-0" /> {attachment}
          </span>
        )}
      </span>
    );
  }

  if (variant === 'expense-desktop') {
    return (
      <span className="truncate max-w-35 md:max-w-50 text-[10px] font-bold" title="Anexo / Comprovante">
        {isSafeImg ? (
          <button
            type="button"
            disabled={loading}
            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer disabled:opacity-60"
            onClick={() => void handleOpenImage()}
          >
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Paperclip className="w-3 h-3" />}
            {loading ? 'Carregando...' : 'Ver Comprovante'}
          </button>
        ) : safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <ExternalLink className="w-3 h-3" /> Link Anexo
          </a>
        ) : (
          <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
            <Paperclip className="w-3 h-3" /> {attachment}
          </span>
        )}
      </span>
    );
  }

  // income-desktop
  if (isSafeImg) {
    return (
      <button
        type="button"
        disabled={loading}
        onClick={() => void handleOpenImage()}
        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer disabled:opacity-60"
        title="Ver comprovante"
      >
        {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Paperclip className="w-3 h-3" />}
        <ExternalLink className="w-2.5 h-2.5" />
      </button>
    );
  }

  if (safeUrl) {
    return (
      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
        title="Abrir anexo"
      >
        <Paperclip className="w-3 h-3" />
        <ExternalLink className="w-2.5 h-2.5" />
      </a>
    );
  }

  return (
    <span className="text-[11px] text-zinc-400 dark:text-zinc-500 inline-flex items-center gap-1">
      <Paperclip className="w-3 h-3" />
      {attachment}
    </span>
  );
}
