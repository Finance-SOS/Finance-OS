import { Router, type Response } from 'express';
import { connectDB } from '../../api/_lib/db.js';
import { safeLogError } from '../../api/_lib/logger.js';
import {
  changePasswordService,
  deleteUserAccountService,
  forgotPasswordService,
  loginService,
  logoutAllSessionsService,
  registerService,
  resetPasswordService,
  updateProfileService,
  verifyUserService,
} from '../../api/_lib/services.js';
import { authenticateToken, type AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Banco de dados desconectado' });

    const result = await registerService((req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>);
    return res.status(result.status).json(result.body);
  } catch (error) {
    safeLogError('POST /api/auth/register', error);
    return res.status(500).json({ error: 'Falha ao criar conta' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Banco de dados desconectado' });

    const result = await loginService((req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>);
    return res.status(result.status).json(result.body);
  } catch (error) {
    safeLogError('POST /api/auth/login', error);
    return res.status(500).json({ error: 'Falha ao realizar login' });
  }
});

const handleGetProfileOrVerify = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Não autorizado' });
    const result = await verifyUserService(req.user);
    return res.status(result.status).json(result.body);
  } catch (error) {
    safeLogError('GET /api/auth/verify|profile', error);
    return res.status(500).json({ error: 'Falha ao verificar sessão' });
  }
};

router.get('/verify', authenticateToken, handleGetProfileOrVerify);
router.get('/profile', authenticateToken, handleGetProfileOrVerify);

const handleProfileUpdate = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Não autorizado' });
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await updateProfileService(req.user, body);
    return res.status(result.status).json(result.body);
  } catch (error) {
    safeLogError('PUT /api/auth/profile', error);
    return res.status(500).json({ error: 'Falha ao atualizar dados do perfil' });
  }
};

router.put('/profile', authenticateToken, handleProfileUpdate);
router.patch('/profile', authenticateToken, handleProfileUpdate);

router.post('/change-password', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Não autorizado' });
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await changePasswordService(req.user, body);
    return res.status(result.status).json(result.body);
  } catch (error) {
    safeLogError('POST /api/auth/change-password', error);
    return res.status(500).json({ error: 'Falha ao alterar senha' });
  }
});

router.post('/logout-all', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Não autorizado' });
    const result = await logoutAllSessionsService(req.user);
    return res.status(result.status).json(result.body);
  } catch (error) {
    safeLogError('POST /api/auth/logout-all', error);
    return res.status(500).json({ error: 'Falha ao encerrar sessões' });
  }
});

const handleDeleteAccount = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Não autorizado' });
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await deleteUserAccountService(req.user, body);
    return res.status(result.status).json(result.body);
  } catch (error) {
    safeLogError('DELETE /api/auth/account', error);
    return res.status(500).json({ error: 'Falha ao excluir conta' });
  }
};

router.delete('/account', authenticateToken, handleDeleteAccount);
router.post('/account', authenticateToken, handleDeleteAccount);

router.post('/forgot-password', async (req, res) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Banco de dados desconectado' });

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await forgotPasswordService(body);
    return res.status(result.status).json(result.body);
  } catch (error) {
    safeLogError('POST /api/auth/forgot-password', error);
    return res.status(500).json({ error: 'Falha ao processar solicitação de recuperação de senha' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Banco de dados desconectado' });

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await resetPasswordService(body);
    return res.status(result.status).json(result.body);
  } catch (error) {
    safeLogError('POST /api/auth/reset-password', error);
    return res.status(500).json({ error: 'Falha ao redefinir a senha' });
  }
});

export default router;
