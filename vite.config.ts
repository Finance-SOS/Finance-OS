import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  const adsenseClient = (process.env.VITE_ADSENSE_CLIENT || '').trim();
  const hasValidAdsenseClient = /^ca-pub-\d{10,20}$/.test(adsenseClient);

  return {
    root: path.resolve(import.meta.dirname, '.'),
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inject-adsense-meta',
        transformIndexHtml(html) {
          if (!hasValidAdsenseClient) return html;
          return html.replace(
            '</head>',
            `    <meta name="google-adsense-account" content="${adsenseClient}" />\n  </head>`
          );
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'favicon.svg',
          'favicon.png',
          'favicon-32x32.png',
          'favicon-192x192.png',
          'apple-touch-icon.png',
        ],
        workbox: {
          cleanupOutdatedCaches: true,
          navigateFallback: null,
          globIgnores: ['**/index.html'],
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) =>
                request.mode === 'navigate' &&
                !url.pathname.startsWith('/api/') &&
                !url.pathname.startsWith('/assets/'),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'html-navigation',
                networkTimeoutSeconds: 3,
              },
            },
          ],
        },
        manifest: {
          name: 'Planilha de Finanças',
          short_name: 'Finanças',
          description: 'Gerencie suas finanças pessoais de forma simples.',
          lang: 'pt-BR',
          theme_color: '#156773',
          background_color: '#eef2f7',
          display: 'standalone',
          icons: [
            {
              src: '/favicon-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/favicon.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable',
            },
            {
              src: '/favicon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
          ],
        },
      }),
    ],
    build: {
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/recharts')) {
              return 'vendor-charts';
            }
            if (id.includes('node_modules/motion')) {
              return 'vendor-motion';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
              return 'vendor-react';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
  };
});
