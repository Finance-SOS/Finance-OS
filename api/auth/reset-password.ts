import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from '../_lib/transactions.js';
import { UserModel } from '../_lib/auth.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

const JWT_SECRET = process.env.JWT_SECRET || "fallback_default_secret_key_change_me";

export default async function handler(
  req: IncomingMessage & { method?: string; body?: unknown },
  res: ServerResponse & {
    status: (code: number) => VercelLikeResponse;
    json: (data: unknown) => void;
  } & VercelLikeResponse
) {
  try {
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'POST,OPTIONS');
      return res.status(204).json(null);
    }

    if (method === 'POST') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Banco de dados desconectado' });
      }

      const payload = parseRequestBody(req.body);
      let { email, code, newPassword } = payload as any;

      if (!email || !code || !newPassword) {
        return res.status(400).json({ error: "E-mail, código e nova senha são obrigatórios" });
      }

      email = String(email).trim().toLowerCase();
      code = String(code).trim();

      if (typeof newPassword !== "string" || newPassword.length < 6) {
        return res.status(400).json({ error: "A nova senha deve ter no mínimo 6 caracteres" });
      }

      const user = await UserModel.findOne({ email });
      if (!user) {
        return res.status(404).json({ error: "Usuário não encontrado" });
      }

      if (!user.resetCode || user.resetCode !== code) {
        return res.status(400).json({ error: "Código de recuperação inválido ou incorreto" });
      }

      if (!user.resetCodeExpires || new Date() > user.resetCodeExpires) {
        return res.status(400).json({ error: "Código de recuperação expirado. Solicite um novo código." });
      }

      user.password = await bcrypt.hash(newPassword, 12);
      user.resetCode = undefined;
      user.resetCodeExpires = undefined;
      await user.save();

      const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(200).json({
        message: "Senha redefinida com sucesso!",
        token,
        user: user.toJSON(),
      });
    }

    res.setHeader('Allow', 'POST,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error(`[auth/reset-password] Fatal Error:`, error);
    return res.status(500).json({
      error: 'Erro interno no servidor',
      details: error.message || 'Erro desconhecido',
    });
  }
}
