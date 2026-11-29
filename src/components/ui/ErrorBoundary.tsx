import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { isChunkLoadError, recoverFromChunkError, forceHardReload } from '../../lib/chunkRecovery';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isChunkError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '', isChunkError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const chunkError = isChunkLoadError(error);
    return {
      hasError: true,
      isChunkError: chunkError,
      errorMessage: chunkError
        ? 'Uma nova versão do aplicativo foi publicada. Atualize a página para carregar os arquivos mais recentes.'
        : error?.message || 'Erro inesperado ao renderizar este componente.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, info.componentStack);
    if (isChunkLoadError(error)) {
      recoverFromChunkError();
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '', isChunkError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full max-w-lg mx-auto my-10 bg-white dark:bg-[#13151a] border border-rose-200 dark:border-rose-900/50 rounded-2xl p-6 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4 border border-rose-500/20">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {this.state.isChunkError
              ? 'Nova versão disponível'
              : this.props.fallbackTitle || 'Algo deu errado nesta tela'}
          </h3>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-1.5 wrap-break-word">
            {this.state.errorMessage}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            {!this.state.isChunkError && (
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tentar novamente</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void forceHardReload()}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                this.state.isChunkError
                  ? 'inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200'
              }`}
            >
              {this.state.isChunkError && <RotateCcw className="w-3.5 h-3.5" />}
              <span>{this.state.isChunkError ? 'Atualizar aplicativo' : 'Recarregar página'}</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
