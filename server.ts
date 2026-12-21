import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { connectDB, stripMongoOperators } from './api/_lib/db.js';
import { getJwtSecret, getOwnerEmail, isSingleOwnerMode } from './api/_lib/auth.js';
import { safeLogError, safeLogSecurityEvent } from './api/_lib/logger.js';

import authRoutes from './server/routes/auth.js';
import transactionRoutes from './server/routes/transactions.js';
import incomeRoutes from './server/routes/incomes.js';
import folderRoutes from './server/routes/folders.js';
import settingsRoutes from './server/routes/settings.js';
import workspaceRoutes from './server/routes/workspace.js';

// Permite `npm start` ativar produção de forma portátil em Windows/Linux/macOS
if (process.argv.includes('--prod') && !process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

// Precedência padrão: .env base, sobrescrito por .env.local
dotenv.config();
dotenv.config({ path: '.env.local', override: true });

// Fail fast em produção se JWT_SECRET estiver ausente
getJwtSecret();
if (isSingleOwnerMode() && !getOwnerEmail()) {
  console.warn('⚠️ WARNING: SINGLE_OWNER_ONLY=true sem OWNER_EMAIL configurado. O login permanecerá bloqueado.');
}

const app = express();
app.disable('x-powered-by');
app.use(compression({ threshold: 1024 }));

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const isDev = process.env.NODE_ENV !== 'production';
const adsenseDisabled = String(process.env.DISABLE_ADSENSE || '').trim().toLowerCase() === 'true';
const adsenseEnabled = !adsenseDisabled;
const clarityEnabled = /^[a-zA-Z0-9_-]{6,32}$/.test(
  (process.env.VITE_CLARITY_PROJECT_ID || process.env.CLARITY_PROJECT_ID || '').trim()
);

// Security Middlewares (CSP explícita compatível com Google Identity Services, Google Fonts, /theme-init.js, Clarity e Google AdSense)
const scriptSrcDirectives: string[] = ["'self'", 'https://accounts.google.com'];
if (clarityEnabled) {
  scriptSrcDirectives.push('https://www.clarity.ms', 'https://scripts.clarity.ms', 'https://*.clarity.ms');
}
if (adsenseEnabled) {
  scriptSrcDirectives.push(
    'https://pagead2.googlesyndication.com',
    'https://googleads.g.doubleclick.net',
    'https://tpc.googlesyndication.com',
    'https://ep1.adtrafficquality.google',
    'https://ep2.adtrafficquality.google',
    'https://fundingchoicesmessages.google.com',
    'https://www.googletagservices.com'
  );
}

app.use(helmet({
  contentSecurityPolicy: isDev
    ? false
    : {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: scriptSrcDirectives,
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          connectSrc: ["'self'", 'https:'],
          frameSrc: adsenseEnabled
            ? [
                "'self'",
                'https://accounts.google.com',
                'https://googleads.g.doubleclick.net',
                'https://tpc.googlesyndication.com',
                'https://ep2.adtrafficquality.google',
                'https://www.google.com',
                'https://fundingchoicesmessages.google.com',
              ]
            : ["'self'", 'https://accounts.google.com'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: [],
        },
      },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

// Permissions-Policy (paridade com vercel.json) + bloqueio explícito de acesso HTTP a /.git, /.env e source maps
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  const reqPath = req.path || '';
  if (
    !reqPath.startsWith('/.well-known/') &&
    (/(?:^|\/)\.(?:git|env|svn|hg|htaccess|htpasswd|DS_Store)/i.test(reqPath) ||
      (!isDev && /\.map$/i.test(reqPath)))
  ) {
    return res.status(404).type('text/plain').send('Not Found');
  }
  next();
});

app.set('trust proxy', 1);

function parseHostSafe(raw?: string): string {
  if (!raw) return '';
  try {
    const clean = raw.trim();
    const withProto = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
    return new URL(withProto).host.toLowerCase();
  } catch {
    return '';
  }
}

const allowedRedirectHosts = new Set(
  [
    parseHostSafe(process.env.FRONTEND_URL),
    parseHostSafe(process.env.VERCEL_URL),
    ...(process.env.ALLOWED_ORIGINS || '').split(',').map((o) => parseHostSafe(o)),
  ].filter(Boolean)
);
const canonicalRedirectHost = parseHostSafe(process.env.FRONTEND_URL) || parseHostSafe(process.env.VERCEL_URL);

// Enforce HTTPS in production behind TLS-terminating reverse proxies (validando Host para evitar Open Redirect)
if (!isDev) {
  app.use((req, res, next) => {
    const proto = req.headers['x-forwarded-proto'];
    const rawProto = Array.isArray(proto) ? proto[0] : proto;
    if (rawProto && rawProto.toLowerCase() === 'http') {
      const incomingHost = (req.headers.host || '').trim().toLowerCase();
      const safeHost =
        incomingHost && allowedRedirectHosts.has(incomingHost)
          ? incomingHost
          : canonicalRedirectHost;
      if (safeHost) {
        const safePath = req.originalUrl.startsWith('/') ? req.originalUrl : '/';
        return res.redirect(301, `https://${safeHost}${safePath}`);
      }
    }
    next();
  });
}

function parseOriginSafe(raw?: string): string {
  if (!raw) return '';
  try {
    return new URL(raw.trim()).origin;
  } catch {
    return '';
  }
}

// Strict CORS com allowlist normalizada em produção (paridade com api/_lib/http.ts)
const CAPACITOR_NATIVE_ORIGINS = new Set([
  'https://localhost',
  'capacitor://localhost',
]);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => parseOriginSafe(o) || o.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (isDev) return callback(null, true);

    const normalizedRaw = origin.trim().toLowerCase();
    if (CAPACITOR_NATIVE_ORIGINS.has(normalizedRaw)) {
      return callback(null, true);
    }

    const parsedOrigin = parseOriginSafe(origin);
    if (!parsedOrigin) {
      return callback(new Error(`CORS origin not allowed: ${origin}`));
    }

    const frontendOrigin = parseOriginSafe(process.env.FRONTEND_URL);
    const vercelRaw = (process.env.VERCEL_URL || '').trim();
    const vercelOrigin = vercelRaw
      ? parseOriginSafe(
          vercelRaw.startsWith('http://') || vercelRaw.startsWith('https://')
            ? vercelRaw
            : `https://${vercelRaw}`
        )
      : '';

    const isAllowed =
      CAPACITOR_NATIVE_ORIGINS.has(parsedOrigin.toLowerCase()) ||
      (Boolean(vercelOrigin) && parsedOrigin === vercelOrigin) ||
      (Boolean(frontendOrigin) && parsedOrigin === frontendOrigin) ||
      allowedOrigins.includes(parsedOrigin) ||
      allowedOrigins.includes(origin);

    if (isAllowed) {
      return callback(null, true);
    }
    return callback(new Error(`CORS origin not allowed: ${origin}`));
  },
  credentials: true,
  maxAge: 86400,
}));

// Disable browser caching and kill stale PWA service worker in development only
if (isDev) {
  app.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  app.get('/sw.js', (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.send(`
      self.addEventListener('install', () => self.skipWaiting());
      self.addEventListener('activate', (event) => {
        event.waitUntil(
          caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
            .then(() => self.registration.unregister())
            .then(() => self.clients.matchAll({ type: 'window' }))
            .then((clients) => {
              clients.forEach((client) => {
                if (client.url && 'navigate' in client) client.navigate(client.url);
              });
            })
        );
      });
    `);
  });

  app.get('/registerSW.js', (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.send(`
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          for (const reg of registrations) reg.unregister();
        });
      }
    `);
  });
}

// Limite maior (4MB) em /api/auth/profile para suportar avatar base64 (validado em 2MB);
// 64KB nos demais endpoints de autenticação; 10MB para rotas de dados/anexos
app.use('/api/auth/profile', express.json({ limit: '4mb' }));
app.use('/api/auth', express.json({ limit: '64kb' }));
app.use(express.json({ limit: '10mb' }));

// Garante Cache-Control: no-store em todas as respostas de API e previne NoSQL Injection / Prototype Pollution
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  if (req.body && typeof req.body === 'object') {
    req.body = stripMongoOperators(req.body);
  }
  next();
});

const isLocalhost = (req: express.Request) => {
  const ip = req.ip || req.socket?.remoteAddress || '';
  return isDev && (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip === '::ffff:127.0.0.1' ||
    req.hostname === 'localhost'
  );
};

app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 10000 : 500,
  skip: isLocalhost,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições a partir deste IP. Por favor, aguarde alguns instantes.' },
}));

app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 2000 : 15,
  skip: isLocalhost,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login. Aguarde alguns minutos.' },
}));

app.use('/api/auth/google', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 2000 : 20,
  skip: isLocalhost,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login com Google. Aguarde alguns minutos.' },
}));

app.use('/api/auth/register', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 2000 : 10,
  skip: isLocalhost,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de cadastro. Aguarde alguns minutos.' },
}));

app.use('/api/auth/forgot-password', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 2000 : 10,
  skip: isLocalhost,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas solicitações de recuperação de senha. Aguarde alguns minutos.' },
}));

app.use('/api/auth/reset-password', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 2000 : 25,
  skip: isLocalhost,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de redefinição de senha. Aguarde alguns minutos.' },
}));

const sensitiveAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 2000 : 20,
  skip: isLocalhost,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas operações sensíveis de conta. Aguarde alguns minutos.' },
});

app.use('/api/auth/change-password', sensitiveAccountLimiter);
app.use('/api/auth/account', sensitiveAccountLimiter);
app.use('/api/auth/logout-all', sensitiveAccountLimiter);

app.use('/api/auth/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 2000 : 120,
  skip: isLocalhost,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de autenticação a partir deste IP. Por favor, tente novamente em alguns minutos.' },
}));

const staticAssetLinksPath = path.resolve(process.cwd(), 'public', '.well-known', 'assetlinks.json');
const hasStaticAssetLinks = fs.existsSync(staticAssetLinksPath);

// Digital Asset Links para compartilhamento de senhas (Google Password Manager) e App Links no Android
app.get('/.well-known/assetlinks.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.setHeader('Access-Control-Allow-Origin', '*');

  const fingerprints = (process.env.ANDROID_SHA256_FINGERPRINTS || '')
    .split(/[\s,;]+/)
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^[0-9A-F]{2}(:[0-9A-F]{2}){31}$/.test(s));

  if (fingerprints.length > 0) {
    const packageName = (process.env.ANDROID_APP_ID || 'app.planilhafinancas.mobile').trim();
    return res.json([
      {
        relation: [
          'delegate_permission/common.get_login_creds',
          'delegate_permission/common.handle_all_urls',
        ],
        target: {
          namespace: 'android_app',
          package_name: packageName,
          sha256_cert_fingerprints: fingerprints,
        },
      },
    ]);
  }

  if (hasStaticAssetLinks) {
    return res.sendFile(staticAssetLinksPath);
  }
  return res.json([]);
});

// Modular API Routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/incomes', incomeRoutes);
app.use('/api/folders', folderRoutes);
app.use('/api', settingsRoutes);
app.use('/api', workspaceRoutes);

// 404 JSON for unknown API routes
app.all('/api/{*splat}', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// Express JSON / CORS / Payload error handler so API always returns valid JSON
app.use((err: { type?: string; message?: string }, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) return next(err);
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload muito grande (limite permitido excedido).' });
  }
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: 'Formato JSON inválido na requisição.' });
  }
  if (typeof err?.message === 'string' && err.message.startsWith('CORS origin not allowed')) {
    safeLogSecurityEvent('security.cors_blocked', { path: req.path });
    return res.status(403).json({ error: 'Origem não autorizada pela política de CORS.' });
  }
  if (req.path.startsWith('/api')) {
    safeLogError('API Error', err, { path: req.path, method: req.method });
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
  next(err);
});

// Pre-warm MongoDB connection (sem COLLSCAN global no boot)
connectDB().catch(() => {});

const staticDistPath = fs.existsSync(path.resolve(process.cwd(), 'dist'))
  ? path.resolve(process.cwd(), 'dist')
  : null;

async function startServer() {
  if (!process.env.VERCEL && isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (staticDistPath) {
    app.use(express.static(staticDistPath, {
      dotfiles: 'deny',
      setHeaders(res, filePath) {
        const base = path.basename(filePath);
        if (
          base === 'index.html' ||
          base === 'sw.js' ||
          base === 'registerSW.js' ||
          base === 'manifest.webmanifest' ||
          base === 'ads.txt' ||
          base === 'robots.txt' ||
          base === 'sitemap.xml'
        ) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        } else if (base === 'theme-init.js' || base.startsWith('favicon') || base === 'apple-touch-icon.png') {
          res.setHeader('Cache-Control', 'public, max-age=86400, must-revalidate');
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }));
    app.get('{*splat}', (req, res) => {
      if (req.path.startsWith('/assets/')) {
        return res.status(404).type('text/plain').send('Asset not found');
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.resolve(staticDistPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT} (${isDev ? 'development' : 'production'})`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
