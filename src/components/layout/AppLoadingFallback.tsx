import { Database, Loader2, RefreshCw, WifiOff, HardDrive } from 'lucide-react';
import type { AppTab } from '../Header';
import { Skeleton } from '../ui/Skeleton';

export type LoadingFallbackReason = 'chunk' | 'connecting' | 'db-disconnected';

export interface AppLoadingFallbackProps {
  variant?: 'fullscreen' | 'section';
  tab?: AppTab;
  message?: string;
  reason?: LoadingFallbackReason;
  isRetrying?: boolean;
  onRetryConnection?: () => void;
  canUseOfflineCache?: boolean;
  onUseOfflineCache?: () => void;
}

function DatabaseConnectionBanner({
  reason,
  isRetrying = false,
  onRetryConnection,
  canUseOfflineCache = false,
  onUseOfflineCache,
  onHero = false,
}: {
  reason: LoadingFallbackReason;
  isRetrying?: boolean;
  onRetryConnection?: () => void;
  canUseOfflineCache?: boolean;
  onUseOfflineCache?: () => void;
  onHero?: boolean;
}) {
  if (reason === 'chunk') return null;

  const isConnecting = reason === 'connecting' || isRetrying;

  if (isConnecting) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl border backdrop-blur-md transition-colors ${
          onHero
            ? 'bg-white/14 border-white/25 text-white'
            : 'velora-card bg-(--surface-card) text-zinc-800 dark:text-zinc-100'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              onHero
                ? 'bg-white/15 border border-white/20 text-emerald-200'
                : 'bg-indigo-500/12 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300'
            }`}
          >
            <Loader2 className="w-4 h-4 animate-spin" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold leading-tight">
              Conectando ao banco de dados...
            </p>
            <p
              className={`text-[11px] sm:text-xs mt-0.5 ${
                onHero ? 'text-white/75' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              Aguarde um instante enquanto sincronizamos seus lançamentos ao vivo.
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
            onHero
              ? 'bg-white/12 border border-white/20 text-white/90'
              : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
          }`}
        >
          <Database className="w-3 h-3" />
          <span>Sincronizando</span>
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border backdrop-blur-md transition-colors ${
        onHero
          ? 'bg-amber-950/35 border-amber-300/35 text-white shadow-lg shadow-black/10'
          : 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300/70 dark:border-amber-500/30 text-amber-950 dark:text-amber-100'
      }`}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <span
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            onHero
              ? 'bg-amber-400/20 border border-amber-300/35 text-amber-200'
              : 'bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-300'
          }`}
        >
          <WifiOff className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold leading-tight">
            Banco de dados ainda não conectado
          </p>
          <p
            className={`text-[11px] sm:text-xs mt-0.5 ${
              onHero ? 'text-white/80' : 'text-amber-800/80 dark:text-amber-200/80'
            }`}
          >
            Reconectando automaticamente assim que o servidor responder.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {onRetryConnection && (
          <button
            type="button"
            onClick={onRetryConnection}
            disabled={isRetrying}
            className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
              onHero
                ? 'bg-white text-indigo-950 hover:bg-slate-50 shadow-sm'
                : 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
            <span>Tentar reconectar</span>
          </button>
        )}

        {canUseOfflineCache && onUseOfflineCache && (
          <button
            type="button"
            onClick={onUseOfflineCache}
            className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              onHero
                ? 'bg-white/12 hover:bg-white/22 border-white/25 text-white'
                : 'bg-white/70 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border-amber-300/70 dark:border-amber-500/30 text-amber-900 dark:text-amber-100'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Ver cache local</span>
          </button>
        )}
      </div>
    </div>
  );
}

function GlassKpiCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="velora-glass rounded-[20px] p-4 sm:p-5 min-h-29 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Skeleton variant="glass" className="w-7 h-7 rounded-lg shrink-0" />
              <Skeleton variant="glass" className="w-24 h-3.5 rounded-full" />
            </div>
            <Skeleton variant="glass" className="w-16 h-5 rounded-full" />
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="space-y-2 flex-1">
              <Skeleton variant="glass" className="w-32 h-7 rounded-lg" />
              <Skeleton variant="glass" className="w-24 h-3 rounded-full" />
            </div>
            <div className="flex items-end gap-1 h-8 shrink-0">
              <Skeleton variant="glass" className="w-1.5 h-3 rounded-full" />
              <Skeleton variant="glass" className="w-1.5 h-5 rounded-full" />
              <Skeleton variant="glass" className="w-1.5 h-4 rounded-full" />
              <Skeleton variant="glass" className="w-1.5 h-7 rounded-full" />
              <Skeleton variant="glass" className="w-1.5 h-6 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function SurfaceKpiCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="velora-card p-4 sm:p-5 min-h-29 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Skeleton className="w-8 h-8 rounded-xl shrink-0" />
              <Skeleton className="w-24 h-3.5 rounded-full" />
            </div>
            <Skeleton className="w-14 h-5 rounded-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="w-32 h-7 rounded-lg" />
            <Skeleton className="w-28 h-3 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 4 Glass KPI Cards sobre o Hero Ocean Teal */}
      <GlassKpiCardsSkeleton />

      {/* Alerta de Vencimentos Próximos */}
      <div className="velora-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Skeleton className="w-6 h-6 rounded-full shrink-0" />
            <Skeleton className="w-40 h-4 rounded-full" />
            <Skeleton className="w-16 h-5 rounded-full" />
          </div>
          <Skeleton className="w-24 h-4 rounded-full" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-(--border-hairline) bg-(--surface-subtle)/60 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="w-20 h-3.5 rounded-full" />
                <Skeleton className="w-20 h-5 rounded-full" />
              </div>
              <div className="space-y-1.5">
                <Skeleton className="w-36 h-4 rounded-lg" />
                <Skeleton className="w-24 h-3 rounded-full" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <Skeleton className="w-24 h-5 rounded-lg" />
                <Skeleton className="w-20 h-8 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bento Row 1: 3 Cards (Fluxo/Donut + Gauge + Dark Feature Card) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 velora-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="w-36 h-4 rounded-full" />
              <Skeleton className="w-24 h-3 rounded-full" />
            </div>
            <Skeleton className="w-20 h-7 rounded-full" />
          </div>
          <div className="flex items-center justify-center py-4">
            <Skeleton className="w-44 h-44 rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Skeleton className="h-9 rounded-xl" />
            <Skeleton className="h-9 rounded-xl" />
          </div>
        </div>

        <div className="lg:col-span-4 velora-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="w-32 h-4 rounded-full" />
            <Skeleton className="w-16 h-6 rounded-full" />
          </div>
          <Skeleton className="w-full h-40 rounded-2xl" />
          <div className="space-y-2.5">
            <Skeleton className="w-full h-3.5 rounded-full" />
            <Skeleton className="w-3/4 h-3.5 rounded-full" />
          </div>
        </div>

        <div className="lg:col-span-3 velora-dark-feature p-5 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <Skeleton variant="glass" className="w-24 h-5 rounded-full" />
            <Skeleton variant="glass" className="w-36 h-7 rounded-lg" />
            <Skeleton variant="glass" className="w-full h-3 rounded-full" />
          </div>
          <Skeleton variant="glass" className="w-full h-24 rounded-2xl" />
          <Skeleton variant="glass" className="w-full h-10 rounded-full" />
        </div>
      </div>

      {/* Bento Row 2: 3 Equal Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="velora-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <Skeleton className="w-36 h-4 rounded-full" />
              <Skeleton className="w-14 h-5 rounded-full" />
            </div>
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((__, rowIdx) => (
                <div key={rowIdx} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-1">
                    <Skeleton className="w-8 h-8 rounded-xl shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <Skeleton className="w-3/4 h-3.5 rounded-full" />
                      <Skeleton className="w-1/2 h-2.5 rounded-full" />
                    </div>
                  </div>
                  <Skeleton className="w-16 h-4 rounded-full shrink-0" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-5">
      <SurfaceKpiCardsSkeleton />

      <div className="velora-card overflow-hidden">
        {/* Toolbar de Busca e Filtros */}
        <div className="p-4 sm:p-5 border-b border-(--border-hairline) flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <Skeleton className="w-full sm:w-64 h-10 rounded-xl" />
            <Skeleton className="w-24 h-10 rounded-xl" />
            <Skeleton className="w-28 h-10 rounded-xl" />
            <Skeleton className="w-24 h-10 rounded-xl hidden sm:block" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="w-28 h-10 rounded-xl" />
            <Skeleton className="w-32 h-10 rounded-xl" />
          </div>
        </div>

        {/* Desktop Rows */}
        <div className="hidden md:block divide-y divide-(--border-hairline)">
          <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-(--surface-subtle)/60">
            <Skeleton className="col-span-4 h-3 rounded-full" />
            <Skeleton className="col-span-2 h-3 rounded-full" />
            <Skeleton className="col-span-2 h-3 rounded-full" />
            <Skeleton className="col-span-2 h-3 rounded-full" />
            <Skeleton className="col-span-2 h-3 rounded-full" />
          </div>
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="grid grid-cols-12 gap-4 items-center px-5 py-4">
              <div className="col-span-4 flex items-center gap-3">
                <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="w-4/5 h-3.5 rounded-full" />
                  <Skeleton className="w-1/2 h-2.5 rounded-full" />
                </div>
              </div>
              <Skeleton className="col-span-2 h-6 rounded-full w-24" />
              <Skeleton className="col-span-2 h-4 rounded-full w-20" />
              <Skeleton className="col-span-2 h-5 rounded-lg w-24" />
              <div className="col-span-2 flex justify-end gap-2">
                <Skeleton className="w-20 h-7 rounded-full" />
                <Skeleton className="w-7 h-7 rounded-lg" />
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-(--border-hairline) p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 flex-1">
                  <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="w-3/4 h-3.5 rounded-full" />
                    <Skeleton className="w-1/2 h-2.5 rounded-full" />
                  </div>
                </div>
                <Skeleton className="w-18 h-6 rounded-full" />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-(--border-hairline)">
                <Skeleton className="w-24 h-5 rounded-lg" />
                <Skeleton className="w-20 h-8 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CardsGridSkeleton() {
  return (
    <div className="space-y-5">
      <SurfaceKpiCardsSkeleton count={4} />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="velora-card p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 flex-1">
                <Skeleton className="w-11 h-11 rounded-2xl shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="w-3/4 h-4 rounded-full" />
                  <Skeleton className="w-1/2 h-3 rounded-full" />
                </div>
              </div>
              <Skeleton className="w-14 h-6 rounded-full" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <Skeleton className="w-20 h-3 rounded-full" />
                <Skeleton className="w-14 h-3 rounded-full" />
              </div>
              <Skeleton className="w-full h-2.5 rounded-full" />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-(--border-hairline)">
              <Skeleton className="w-24 h-5 rounded-lg" />
              <Skeleton className="w-24 h-8 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-3 velora-card p-3 space-y-2 h-fit">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="w-full h-10 rounded-xl" />
        ))}
      </div>
      <div className="lg:col-span-9 velora-card p-5 sm:p-6 space-y-6">
        <div className="space-y-2 pb-4 border-b border-(--border-hairline)">
          <Skeleton className="w-48 h-6 rounded-lg" />
          <Skeleton className="w-72 max-w-full h-3.5 rounded-full" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="w-28 h-3 rounded-full" />
              <Skeleton className="w-full h-11 rounded-xl" />
            </div>
          ))}
        </div>
        <Skeleton className="w-full h-24 rounded-2xl" />
        <div className="flex justify-end">
          <Skeleton className="w-36 h-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}

function FullscreenAppSkeleton({ message }: { message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message}
      className="min-h-dvh bg-(--surface-canvas) relative overflow-x-hidden flex flex-col"
    >
      <span className="sr-only">{message}</span>
      <div
        aria-hidden="true"
        className="velora-hero-backdrop absolute inset-x-0 top-0 h-135 sm:h-122.5 lg:h-113.75 pointer-events-none z-0"
      />

      {/* Top Nav Skeleton */}
      <div className="w-full max-w-340 mx-auto px-3 sm:px-6 lg:px-8 pt-safe relative z-10">
        <div className="h-15 sm:h-18 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Skeleton variant="glass" className="w-9 h-9 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton variant="glass" className="w-20 h-4 rounded-full" />
              <Skeleton variant="glass" className="w-14 h-2.5 rounded-full hidden sm:block" />
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-1.5 px-2 py-1.5 rounded-full velora-glass">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} variant="glass" className="w-20 h-8 rounded-full" />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Skeleton variant="glass" className="w-9 h-9 rounded-full hidden sm:block" />
            <Skeleton variant="glass" className="w-9 h-9 rounded-full" />
            <Skeleton variant="glass" className="w-9 h-9 rounded-full" />
          </div>
        </div>

        {/* Hero Heading Skeleton */}
        <div className="pt-2 pb-5 sm:pt-3 sm:pb-6 flex flex-col xl:flex-row justify-between items-start xl:items-end gap-4">
          <div className="space-y-2.5">
            <Skeleton variant="glass" className="w-44 h-6 rounded-full" />
            <Skeleton variant="glass" className="w-64 h-9 rounded-xl" />
            <Skeleton variant="glass" className="w-80 max-w-[82vw] h-3.5 rounded-full" />
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Skeleton variant="glass" className="w-36 h-10 rounded-full" />
            <Skeleton variant="glass" className="w-32 h-10 rounded-full" />
          </div>
        </div>
      </div>

      {/* Main Bento Skeleton */}
      <div className="flex-1 w-full max-w-340 mx-auto px-4 sm:px-6 lg:px-8 pb-12 relative z-10">
        <DashboardSkeleton />
      </div>
    </div>
  );
}

export function AppLoadingFallback({
  variant = 'section',
  tab = 'overview',
  message = 'Carregando...',
  reason = 'chunk',
  isRetrying = false,
  onRetryConnection,
  canUseOfflineCache = false,
  onUseOfflineCache,
}: AppLoadingFallbackProps) {
  if (variant === 'fullscreen') {
    return <FullscreenAppSkeleton message={message} />;
  }

  const renderTabSkeleton = () => {
    switch (tab) {
      case 'transactions':
      case 'incomes':
        return <TableSkeleton />;
      case 'planning':
      case 'savings':
        return <CardsGridSkeleton />;
      case 'settings':
        return <SettingsSkeleton />;
      case 'overview':
      default:
        return <DashboardSkeleton />;
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message}
      className="space-y-4 sm:space-y-5"
    >
      <span className="sr-only">{message}</span>
      <DatabaseConnectionBanner
        reason={reason}
        isRetrying={isRetrying}
        onRetryConnection={onRetryConnection}
        canUseOfflineCache={canUseOfflineCache}
        onUseOfflineCache={onUseOfflineCache}
        onHero={tab === 'overview'}
      />
      {renderTabSkeleton()}
    </div>
  );
}
