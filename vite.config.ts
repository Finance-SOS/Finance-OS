import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const SHA256_FINGERPRINT_RE = /^[0-9A-F]{2}(:[0-9A-F]{2}){31}$/i;

function parseSha256Fingerprints(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map((s) => s.trim().toUpperCase())
    .filter((s) => SHA256_FINGERPRINT_RE.test(s));
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const adsenseClient = (env.VITE_ADSENSE_CLIENT || process.env.VITE_ADSENSE_CLIENT || '').trim();
  const hasValidAdsenseClient = /^ca-pub-\d{10,20}$/.test(adsenseClient);
  const rawClarityId = (
    env.VITE_CLARITY_PROJECT_ID ||
    env.CLARITY_PROJECT_ID ||
    process.env.VITE_CLARITY_PROJECT_ID ||
    process.env.CLARITY_PROJECT_ID ||
    ''
  ).trim();
  const resolvedClarityId = /^[a-zA-Z0-9_-]{6,32}$/.test(rawClarityId) ? rawClarityId : '';
  const androidAppId = (
    env.ANDROID_APP_ID ||
    process.env.ANDROID_APP_ID ||
    'app.planilhafinancas.mobile'
  ).trim();
  const androidFingerprints = parseSha256Fingerprints(
    env.ANDROID_SHA256_FINGERPRINTS || process.env.ANDROID_SHA256_FINGERPRINTS || ''
  );

  return {
    root: path.resolve(import.meta.dirname, '.'),
    ...(resolvedClarityId
      ? {
          define: {
            'import.meta.env.VITE_CLARITY_PROJECT_ID': JSON.stringify(resolvedClarityId),
          },
        }
      : {}),
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'manage-adsense-head',
        transformIndexHtml(html) {
          const isAndroidBuild = String(env.ANDROID_BUILD || process.env.ANDROID_BUILD || '').trim().toLowerCase() === 'true';
          if (isAndroidBuild) {
            // Política do Google: remove script e meta do AdSense no bundle embarcado do APK Android
            return html
              .replace(/\s*<meta\s+name="google-adsense-account"[^>]*>\s*/gi, '\n')
              .replace(/\s*<script[^>]*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^>]*><\/script>\s*/gi, '\n');
          }
          if (!hasValidAdsenseClient) return html;
          let out = html;
          if (!/name="google-adsense-account"/i.test(out)) {
            out = out.replace(
              '</head>',
              `    <meta name="google-adsense-account" content="${adsenseClient}" />\n  </head>`
            );
          }
          return out;
        },
      },
      {
        name: 'generate-android-assetlinks',
        writeBundle(options) {
          if (androidFingerprints.length === 0) return;
          const outDir = options.dir || path.resolve(import.meta.dirname, 'dist');
          const wellKnownDir = path.join(outDir, '.well-known');
          fs.mkdirSync(wellKnownDir, { recursive: true });
          const payload = [
            {
              relation: [
                'delegate_permission/common.get_login_creds',
                'delegate_permission/common.handle_all_urls',
              ],
              target: {
                namespace: 'android_app',
                package_name: androidAppId,
                sha256_cert_fingerprints: androidFingerprints,
              },
            },
          ];
          fs.writeFileSync(
            path.join(wellKnownDir, 'assetlinks.json'),
            `${JSON.stringify(payload, null, 2)}\n`,
            'utf8'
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
          globPatterns: ['**/*.{css,svg,ico,webmanifest}', 'theme-init.js'],
          globIgnores: ['**/index.html', '**/auth-finance-illustration.jpg'],
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/assets/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'hashed-assets',
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
              },
            },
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
          name: 'Finance OS — Finanças',
          short_name: 'Finanças',
          description: 'Controle financeiro pessoal em Bento Grid Ocean Teal com sincronização em tempo real e Assistente local.',
          lang: 'pt-BR',
          theme_color: '#156773',
          background_color: '#eef3f4',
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
      sourcemap: false,
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 40,
              },
              {
                name: 'vendor-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-motion',
                test: /node_modules[\\/](motion|framer-motion)[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-anime',
                test: /node_modules[\\/]animejs[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-charts',
                test: /node_modules[\\/](recharts|d3-|victory-vendor|react-is)[\\/]/,
                priority: 10,
              },
            ],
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
