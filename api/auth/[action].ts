import type { IncomingMessage, ServerResponse } from 'http';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDB, parseRequestBody } from '../_lib/transactions.js';
import { UserModel, authenticateToken } from '../_lib/auth.js';
import { sendPasswordResetEmail } from '../_lib/emailService.js';
import { seedInitialUserData } from '../_lib/initialUserData.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_default_secret_key_change_me';

function extractAction(req: IncomingMessage & { query?: Record<string, string | string[]> }): string {
  const queryAction = req.query?.action;
  if (typeof queryAction === 'string' && queryAction.trim()) {
    return queryAction.trim().toLowerCase();
  }
  if (Array.isArray(queryAction) && queryAction[0]) {
    return queryAction[0].trim().toLowerCase();
  }
  const cleanUrl = (req.url || '').split('?')[0];
  const parts = cleanUrl.split('/').filter(Boolean);
  return (parts[parts.length - 1] || '').toLowerCase();
}

export default async function handler(
  req: IncomingMessage & { method?: string; body?: unknown; query?: Record<string, string | string[]> },
  res: ServerResponse & {
    status: (code: number) => VercelLikeResponse;
    json: (data: unknown) => void;
  } & VercelLikeResponse
) {
  try {
    const method = (req.method || 'GET').toUpperCase();
    const action = extractAction(req);

    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'GET,POST,PUT,PATCH,OPTIONS');
      return res.status(204).json(null);
    }

    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Banco de dados desconectado' });
    }

    // 1. LOGIN
    if (action === 'login') {
      if (method !== 'POST') {
        res.setHeader('Allow', 'POST,OPTIONS');
        return res.status(405).json({ error: 'Method not allowed' });
      }

      const payload: any = parseRequestBody(req.body);
      let { email, password, rememberMe } = payload || {};
      if (!email || !password) {
        return res.status(400).json({ error: 'Email e senha são obrigatórios' });
      }

      email = String(email).trim().toLowerCase();
      const user = await UserModel.findOne({ email });
      if (!user) {
        return res.status(401).json({ error: 'E-mail ou senha incorretos' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'E-mail ou senha incorretos' });
      }

      const expiresIn = rememberMe === false ? '12h' : '30d';
      const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn });
      return res.status(200).json({ token, user: user.toJSON() });
    }

    // 2. REGISTER
    if (action === 'register') {
      if (method !== 'POST') {
        res.setHeader('Allow', 'POST,OPTIONS');
        return res.status(405).json({ error: 'Method not allowed' });
      }

      const payload: any = parseRequestBody(req.body);
      let { email, password } = payload || {};
      if (!email || !password) {
        return res.status(400).json({ error: 'Email e senha são obrigatórios' });
      }

      email = String(email).trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Formato de e-mail inválido' });
      }

      if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ error: 'A senha deve ter no mínimo 6 caracteres' });
      }

      const existingUser = await UserModel.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ error: 'Este e-mail já está cadastrado' });
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const newUser = new UserModel({ email, password: hashedPassword });
      await newUser.save();

      await seedInitialUserData(newUser._id.toString());

      const token = jwt.sign({ userId: newUser._id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(201).json({ token, user: newUser.toJSON() });
    }

    // 3. VERIFY TOKEN
    if (action === 'verify') {
      if (method !== 'GET') {
        res.setHeader('Allow', 'GET,OPTIONS');
        return res.status(405).json({ error: 'Method not allowed' });
      }

      const userPayload = authenticateToken(req);
      if (!userPayload) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const user = await UserModel.findById(userPayload.userId);
      if (!user) {
        return res.status(404).json({ error: 'Usuário não encontrado' });
      }

      return res.status(200).json({ user: user.toJSON() });
    }

    // 4. PROFILE
    if (action === 'profile') {
      const userPayload = authenticateToken(req);
      if (!userPayload) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      if (method === 'GET') {
        const user = await UserModel.findById(userPayload.userId);
        if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });
        return res.status(200).json({ user: user.toJSON() });
      }

      if (method === 'PUT' || method === 'PATCH') {
        const body: any = parseRequestBody(req.body);
        const { name, avatar, phone, bio, occupation } = body || {};
        const updateData: any = {};

        if (name !== undefined) updateData.name = typeof name === 'string' ? name.trim() : '';
        if (avatar !== undefined) updateData.avatar = typeof avatar === 'string' ? avatar : '';
        if (phone !== undefined) updateData.phone = typeof phone === 'string' ? phone.trim() : '';
        if (bio !== undefined) updateData.bio = typeof bio === 'string' ? bio.trim() : '';
        if (occupation !== undefined) updateData.occupation = typeof occupation === 'string' ? occupation.trim() : '';

        const user = await UserModel.findByIdAndUpdate(
          userPayload.userId,
          { $set: updateData },
          { returnDocument: 'after', runValidators: true }
        );

        if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

        return res.status(200).json({
          success: true,
          message: 'Perfil atualizado com sucesso!',
          user: user.toJSON(),
        });
      }

      res.setHeader('Allow', 'GET,PUT,PATCH,OPTIONS');
      return res.status(405).json({ error: 'Method not allowed' });
    }

    // 5. FORGOT PASSWORD
    if (action === 'forgot-password') {
      if (method !== 'POST') {
        res.setHeader('Allow', 'POST,OPTIONS');
        return res.status(405).json({ error: 'Method not allowed' });
      }

      const payload: any = parseRequestBody(req.body);
      let { email } = payload || {};
      if (!email) return res.status(400).json({ error: 'O e-mail é obrigatório' });

      email = String(email).trim().toLowerCase();
      const user = await UserModel.findOne({ email });
      if (!user) {
        return res.status(404).json({ error: 'Não encontramos nenhuma conta com este e-mail' });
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

      return res.status(200).json({
        message: emailResult.isTestAccount
          ? 'Código de verificação gerado! Confira o link de visualização abaixo.'
          : 'Código de verificação enviado para o seu e-mail! Verifique sua caixa de entrada e spam.',
        emailSent: true,
        provider: emailResult.provider,
        isTestAccount: emailResult.isTestAccount,
        previewUrl: emailResult.previewUrl || undefined,
      });
    }

    // 6. RESET PASSWORD
    if (action === 'reset-password') {
      if (method !== 'POST') {
        res.setHeader('Allow', 'POST,OPTIONS');
        return res.status(405).json({ error: 'Method not allowed' });
      }

      const payload: any = parseRequestBody(req.body);
      let { email, code, newPassword } = payload || {};

      if (!email || !code || !newPassword) {
        return res.status(400).json({ error: 'E-mail, código e nova senha são obrigatórios' });
      }

      email = String(email).trim().toLowerCase();
      code = String(code).trim();

      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        return res.status(400).json({ error: 'A nova senha deve ter no mínimo 6 caracteres' });
      }

      const user = await UserModel.findOne({ email });
      if (!user) {
        return res.status(404).json({ error: 'Usuário não encontrado' });
      }

      if (!user.resetCode || user.resetCode !== code) {
        return res.status(400).json({ error: 'Código de recuperação inválido ou incorreto' });
      }

      if (!user.resetCodeExpires || new Date() > user.resetCodeExpires) {
        return res.status(400).json({ error: 'Código de recuperação expirado. Solicite um novo código.' });
      }

      user.password = await bcrypt.hash(newPassword, 12);
      user.resetCode = undefined;
      user.resetCodeExpires = undefined;
      await user.save();

      const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(200).json({
        message: 'Senha redefinida com sucesso!',
        token,
        user: user.toJSON(),
      });
    }

    return res.status(404).json({ error: `Auth action '${action}' not found` });
  } catch (error: any) {
    console.error('[auth/[action]] Fatal Error:', error);
    return res.status(500).json({
      error: 'Erro interno no servidor',
      details: error?.message || 'Erro desconhecido',
    });
  }
}
