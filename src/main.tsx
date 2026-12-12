import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installApiFetchInterceptor } from './lib/apiBase';
import { recoverFromChunkError } from './lib/chunkRecovery';
import { setupClarityConsentListener } from './lib/clarity';

// No APK embarcado (Capacitor), redireciona automaticamente chamadas `/api/*` para a API em produção
installApiFetchInterceptor();

// Inicializa Microsoft Clarity sob demanda respeitando consentimento LGPD
setupClarityConsentListener();

// Recupera automaticamente quando um novo deploy invalida chunks JS ou CSS antigos em cache
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  recoverFromChunkError();
});

window.addEventListener(
  'error',
  (event) => {
    const target = event.target;
    if (
      target instanceof HTMLLinkElement &&
      target.rel === 'stylesheet' &&
      target.href.includes('/assets/')
    ) {
      recoverFromChunkError();
    } else if (
      target instanceof HTMLScriptElement &&
      target.src.includes('/assets/')
    ) {
      recoverFromChunkError();
    }
  },
  true
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
