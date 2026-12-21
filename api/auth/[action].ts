import { connectDB, parseRequestBody } from '../_lib/db.js';
import { authenticateToken, extractAuthToken } from '../_lib/auth.js';
import { getPrimaryGoogleClientId } from '../_lib/googleAuth.js';
import {
  clearAuthCookieOnResponse,
  enforceServerlessRateLimit,
  extractTokenFromServiceBody,
  getQueryParam,
  handleOptionsPreflight,
  sendInternalError,
  setAuthCookieOnResponse,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../_lib/http.js';
import {
  changePasswordService,
  deleteUserAccountService,
  forgotPasswordService,
  googleLoginService,
  loginService,
  logoutAllSessionsService,
  registerService,
  resetPasswordService,
  updateProfileService,
  verifyUserService,
} from '../_lib/services/auth.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  try {
    if (handleOptionsPreflight(req, res, 'GET,POST,PUT,PATCH,DELETE,OPTIONS')) return;

    const method = (req.method || 'GET').toUpperCase();
    const action = getQueryParam(req, 'action') || (req.url || '').split('?')[0].split('/').pop() || '';

    // Rate limiting em memória nas rotas de autenticação na Vercel (com bucket fixo para ações desconhecidas)
    if (action === 'register' || action === 'login' || action === 'google' || action === 'forgot-password' || action === 'reset-password') {
      const limit =
        action === 'register' || action === 'forgot-password'
          ? 10
          : action === 'login'
            ? 15
            : action === 'google'
              ? 20
              : 25;
      if (!enforceServerlessRateLimit(req, res, `auth:${action}`, limit, 15 * 60 * 1000)) {
        return;
      }
    } else if (action === 'google-config') {
      if (!enforceServerlessRateLimit(req, res, 'auth:google-config', 120, 15 * 60 * 1000)) {
        return;
      }
      if (method === 'GET') {
        const clientId = getPrimaryGoogleClientId();
        return res.status(200).json({ enabled: Boolean(clientId), clientId });
      }
      return res.status(405).json({ error: 'Method not allowed' });
    } else if (action === 'change-password' || action === 'account' || action === 'logout-all') {
      if (!enforceServerlessRateLimit(req, res, `auth:${action}`, 20, 15 * 60 * 1000)) {
        return;
      }
    } else if (action === 'logout') {
      if (!enforceServerlessRateLimit(req, res, 'auth:logout', 60, 15 * 60 * 1000)) {
        return;
      }
      if (method === 'POST') {
        clearAuthCookieOnResponse(res);
        return res.status(200).json({ ok: true });
      }
      return res.status(405).json({ error: 'Method not allowed' });
    } else if (action === 'verify' || action === 'profile') {
      if (!enforceServerlessRateLimit(req, res, `auth:${action}`, 120, 15 * 60 * 1000)) {
        return;
      }
    } else {
      if (!enforceServerlessRateLimit(req, res, 'auth:unknown', 30, 15 * 60 * 1000)) {
        return;
      }
      return res.status(404).json({ error: 'Auth endpoint not found' });
    }

    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Banco de dados desconectado' });
    }

    if (action === 'register' && method === 'POST') {
      const body = parseRequestBody(req.body);
      const result = await registerService(body);
      const issuedToken = result.status < 300 ? extractTokenFromServiceBody(result.body) : null;
      if (issuedToken) {
        setAuthCookieOnResponse(res, issuedToken, body.rememberMe !== false);
      }
      return res.status(result.status).json(result.body);
    }

    if (action === 'login' && method === 'POST') {
      const body = parseRequestBody(req.body);
      const result = await loginService(body);
      const issuedToken = result.status < 300 ? extractTokenFromServiceBody(result.body) : null;
      if (issuedToken) {
        setAuthCookieOnResponse(res, issuedToken, body.rememberMe !== false);
      }
      return res.status(result.status).json(result.body);
    }

    if (action === 'google' && method === 'POST') {
      const body = parseRequestBody(req.body);
      const result = await googleLoginService(body);
      const issuedToken = result.status < 300 ? extractTokenFromServiceBody(result.body) : null;
      if (issuedToken) {
        setAuthCookieOnResponse(res, issuedToken, body.rememberMe !== false);
      }
      return res.status(result.status).json(result.body);
    }

    if (action === 'verify' && method === 'GET') {
      const payload = authenticateToken(req);
      if (!payload) return res.status(401).json({ error: 'Não autorizado' });
      const result = await verifyUserService(payload);
      // Migração transparente: se o usuário ainda enviou Bearer legado na Web, emite cookie HttpOnly
      if (result.status < 300) {
        const extracted = extractAuthToken(req);
        if (extracted?.source === 'bearer') {
          setAuthCookieOnResponse(res, extracted.token, true);
        }
      }
      return res.status(result.status).json(result.body);
    }

    if (action === 'profile') {
      const payload = authenticateToken(req);
      if (!payload) return res.status(401).json({ error: 'Não autorizado' });

      if (method === 'GET') {
        const result = await verifyUserService(payload);
        return res.status(result.status).json(result.body);
      }
      if (method === 'PUT' || method === 'PATCH') {
        const result = await updateProfileService(payload, parseRequestBody(req.body));
        return res.status(result.status).json(result.body);
      }
      return res.status(405).json({ error: 'Method not allowed' });
    }

    if (action === 'change-password' && method === 'POST') {
      const payload = authenticateToken(req);
      if (!payload) return res.status(401).json({ error: 'Não autorizado' });
      const result = await changePasswordService(payload, parseRequestBody(req.body));
      const issuedToken = result.status < 300 ? extractTokenFromServiceBody(result.body) : null;
      if (issuedToken) {
        setAuthCookieOnResponse(res, issuedToken, true);
      }
      return res.status(result.status).json(result.body);
    }

    if (action === 'logout-all' && method === 'POST') {
      const payload = authenticateToken(req);
      if (!payload) return res.status(401).json({ error: 'Não autorizado' });
      const result = await logoutAllSessionsService(payload);
      if (result.status < 300) clearAuthCookieOnResponse(res);
      return res.status(result.status).json(result.body);
    }

    if (action === 'account' && (method === 'DELETE' || method === 'POST')) {
      const payload = authenticateToken(req);
      if (!payload) return res.status(401).json({ error: 'Não autorizado' });
      const result = await deleteUserAccountService(payload, parseRequestBody(req.body));
      if (result.status < 300) clearAuthCookieOnResponse(res);
      return res.status(result.status).json(result.body);
    }

    if (action === 'forgot-password' && method === 'POST') {
      const result = await forgotPasswordService(parseRequestBody(req.body));
      return res.status(result.status).json(result.body);
    }

    if (action === 'reset-password' && method === 'POST') {
      const result = await resetPasswordService(parseRequestBody(req.body));
      const issuedToken = result.status < 300 ? extractTokenFromServiceBody(result.body) : null;
      if (issuedToken) {
        setAuthCookieOnResponse(res, issuedToken, true);
      }
      return res.status(result.status).json(result.body);
    }

    return res.status(404).json({ error: 'Auth endpoint not found' });
  } catch (error) {
    return sendInternalError(res, 'auth', error);
  }
}
