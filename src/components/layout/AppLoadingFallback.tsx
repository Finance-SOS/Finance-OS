interface AppLoadingFallbackProps {
  variant?: 'fullscreen' | 'section';
  message?: string;
}

export function AppLoadingFallback({
  variant = 'section',
  message = 'Carregando...',
}: AppLoadingFallbackProps) {
  if (variant === 'fullscreen') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-(--surface-canvas) text-xs font-medium text-zinc-500">
        {message}
      </div>
    );
  }

  return (
    <div className="p-12 text-center text-xs font-bold text-zinc-500">
      {message}
    </div>
  );
}
