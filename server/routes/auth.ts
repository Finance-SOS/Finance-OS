import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../api/_lib/db.js';
import { UserModel } from '../../api/_lib/models.js';
import { seedInitialUserData } from '../../api/_lib/initialUserData.js';
import { getJwtSecret } from '../../api/_lib/auth.js';
import { sendPasswordResetEmail } from '../../api/_lib/emailService.js';
import { sanitizeProfilePayload } from '../../api/_lib/validators.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Banco de dados desconectado' });

    let { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });

    email = String(email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return res.status(400).json({ error: 'Formato de e-mail inválido' });

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'A senha deve ter no mínimo 6 caracteres' });
    }

    const existingUser = await UserModel.findOne({ email });
    if (existingUser) return res.status(400).json({ error: 'E-mail já cadastrado. Faça login ou utilize outro e-mail.' });

    const hashedPassword = await bcrypt.hash(password, 12);
    const newUser = new UserModel({ email, password: hashedPassword });
    await newUser.save();

    await seedInitialUserData(newUser._id.toString(), true);

    const token = jwt.sign({ userId: newUser._id, email: newUser.email }, getJwtSecret(), { expiresIn: '7d' });
    res.status(201).json({ token, user: newUser.toJSON() });
  } catch {
    res.status(500).json({ error: 'Falha ao registrar usuário' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Banco de dados desconectado' });

    let { email, password, rememberMe } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });

    email = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email });
    if (!user) return res.status(401).json({ error: 'E-mail ou senha incorretos' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'E-mail ou senha incorretos' });

    const expiresIn = rememberMe === false ? '12h' : '30d';
    const token = jwt.sign({ userId: user._id, email: user.email }, getJwtSecret(), { expiresIn });
    res.json({ token, user: user.toJSON() });
  } catch {
    res.status(500).json({ error: 'Falha ao realizar login' });
  }
});

router.get('/verify', authenticateToken, async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) {
      return res.json({ user: { id: req.user.userId, email: req.user.email } });
    }
    const user = await UserModel.findById(req.user.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: user.toJSON() });
  } catch {
    res.status(500).json({ error: 'Verification failed' });
  }
});

const handleProfileUpdate = async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Banco de dados desconectado' });

    const { data: updateData, error: validationErr } = sanitizeProfilePayload(req.body || {});
    if (validationErr || !updateData) {
      return res.status(400).json({ error: validationErr || 'Dados de perfil inválidos' });
    }

    const targetUserId = req.user?.userId || req.user?.id || req.user?._id;
    if (!targetUserId) return res.status(401).json({ error: 'Identificador de usuário ausente no token' });

    const user = await UserModel.findByIdAndUpdate(
      targetUserId,
      { $set: updateData },
      { returnDocument: 'after', runValidators: true }
    );

    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

    return res.json({
      success: true,
      message: 'Perfil atualizado com sucesso!',
      user: user.toJSON(),
    });
  } catch (error: any) {
    console.error('Erro ao atualizar perfil:', error);
    return res.status(500).json({ error: error?.message || 'Falha ao atualizar dados do perfil' });
  }
};

router.put('/profile', authenticateToken, handleProfileUpdate);
router.patch('/profile', authenticateToken, handleProfileUpdate);

router.post('/forgot-password', async (req, res) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Banco de dados desconectado' });

    let { email } = req.body;
    if (!email) return res.status(400).json({ error: 'O e-mail é obrigatório' });

    email = String(email).trim().toLowerCase();
    const user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'Não encontramos nenhuma conta cadastrada com este e-mail' });
    }

    const resetCode = crypto.randomInt(100000, 1000000).toString();
    user.resetCode = resetCode;
    user.resetCodeExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const emailResult = await sendPasswordResetEmail(email, resetCode);

    if (!emailResult.success) {
      return res.status(502).json({
        error: `Falha no envio de e-mail: ${emailResult.error || 'Não foi possível conectar ao servidor SMTP'}`,
        emailSent: false,
      });
    }

    return res.json({
      message: emailResult.isTestAccount
        ? 'Código de verificação gerado! Confira o link de visualização abaixo.'
        : 'Código de verificação enviado para o seu e-mail! Verifique sua caixa de entrada e spam.',
      emailSent: true,
      provider: emailResult.provider,
      isTestAccount: emailResult.isTestAccount,
      previewUrl: emailResult.previewUrl || undefined,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ error: 'Falha ao processar solicitação de recuperação de senha' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Banco de dados desconectado' });

    let { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: 'E-mail, código e nova senha são obrigatórios' });
    }

    email = String(email).trim().toLowerCase();
    code = String(code).trim();

    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'A nova senha deve ter no mínimo 6 caracteres' });
    }

    const user = await UserModel.findOne({ email });
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

    const storedCode = user.resetCode || '';
    const storedBuf = Buffer.from(storedCode, 'utf8');
    const providedBuf = Buffer.from(code, 'utf8');
    const codesMatch =
      storedBuf.length > 0 &&
      storedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(storedBuf, providedBuf);

    if (!codesMatch) {
      return res.status(400).json({ error: 'Código de recuperação inválido ou incorreto' });
    }

    if (!user.resetCodeExpires || new Date() > user.resetCodeExpires) {
      return res.status(400).json({ error: 'Código de recuperação expirado. Por favor, solicite um novo código.' });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.resetCode = undefined;
    user.resetCodeExpires = undefined;
    await user.save();

    const token = jwt.sign({ userId: user._id, email: user.email }, getJwtSecret(), { expiresIn: '7d' });
    return res.json({
      message: 'Senha redefinida com sucesso!',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ error: 'Falha ao redefinir a senha' });
  }
});

export default router;
