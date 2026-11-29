import { lazy, type ComponentType } from 'react';

const RELOAD_GUARD_KEY = 'financas_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

let reloadInFlight = false;

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';

  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('importing a module script failed') ||
    lower.includes('error loading dynamically imported module') ||
    lower.includes('loading chunk') ||
    lower.includes('chunkloaderror') ||
    lower.includes('unable to preload css')
  );
}

/**
 * Recarrega a página automaticamente no máximo uma vez dentro da janela de cooldown
 * quando um deploy novo invalida hashes de chunks/CSS antigos em cache.
 */
export function recoverFromChunkError(): boolean {
  if (typeof window === 'undefined') return false;
  // Se um reload já foi disparado nesta mesma sessão (ex: vite:preloadError + React.lazy simultâneos),
  // retorna true para manter o Suspense ativo sem piscar o ErrorBoundary.
  if (reloadInFlight) return true;

  try {
    const now = Date.now();
    const lastReload = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
    if (lastReload && now - lastReload < RELOAD_COOLDOWN_MS) {
      return false;
    }
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
  } catch {
    // sessionStorage indisponível: ainda tenta recarregar uma vez via flag em memória
  }

  reloadInFlight = true;
  void forceHardReload();
  return true;
}

/**
 * Remove Service Workers antigos e limpa caches locais antes de recarregar,
 * garantindo o download do index.html e dos assets mais recentes.
 */
export async function forceHardReload(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister().catch(() => false)));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key).catch(() => false)));
    }
  } catch {
    // Ignora falhas de permissão em modos privados
  } finally {
    window.location.reload();
  }
}

/**
 * Wrapper para React.lazy que recupera automaticamente de erros de chunk desatualizado
 * após novos deploys sem derrubar a tela no ErrorBoundary.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch (error) {
      if (isChunkLoadError(error) && recoverFromChunkError()) {
        // Mantém Suspense ativo enquanto a página recarrega com os novos assets
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    }
  });
}
