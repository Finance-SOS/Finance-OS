import { connectDB, parseRequestBody } from '../_lib/db.js';
import { authenticateToken } from '../_lib/auth.js';
import {
  checkServerlessRateLimit,
  getQueryParam,
  handleOptionsPreflight,
  sendInternalError,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../_lib/http.js';
import {
  forgotPasswordService,
  loginService,
  resetPasswordService,
  updateProfileService,
  verifyUserService,
} from '../_lib/services.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  try {
    if (handleOptionsPreflight(req, res, 'GET,POST,PUT,PATCH,OPTIONS')) return;

    const method = (req.method || 'GET').toUpperCase();
    const action = getQueryParam(req, 'action') || (req.url || '').split('?')[0].split('/').pop() || '';

    if (action === 'register') {
      return res.status(403).json({
        error: 'Cadastro de novos usuários desativado. Acesso restrito ao proprietário.',
      });
    }

    // Rate limiting em memória nas rotas públicas de autenticação na Vercel
    if (action === 'login' || action === 'forgot-password' || action === 'reset-password') {
      const rl = checkServerlessRateLimit(req, `auth:${action}`, 30, 15 * 60 * 1000);
      if (!rl.allowed) {
        if (rl.retryAfterSec) res.setHeader('Retry-After', String(rl.retryAfterSec));
        return res.status(429).json({
          error: 'Muitas tentativas de autenticação. Por favor, aguarde alguns minutos.',
        });
      }
    }

    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Banco de dados desconectado' });
    }

    if (action === 'login' && method === 'POST') {
      const result = await loginService(parseRequestBody(req.body));
      return res.status(result.status).json(result.body);
    }

    if (action === 'verify' && method === 'GET') {
      const payload = authenticateToken(req);
      if (!payload) return res.status(401).json({ error: 'Não autorizado' });
      const result = await verifyUserService(payload);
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

    if (action === 'forgot-password' && method === 'POST') {
      const result = await forgotPasswordService(parseRequestBody(req.body));
      return res.status(result.status).json(result.body);
    }

    if (action === 'reset-password' && method === 'POST') {
      const result = await resetPasswordService(parseRequestBody(req.body));
      return res.status(result.status).json(result.body);
    }

    return res.status(404).json({ error: 'Auth endpoint not found' });
  } catch (error) {
    return sendInternalError(res, 'auth', error);
  }
}
