import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from '../_lib/transactions.js';
import { UserModel } from '../_lib/auth.js';
import { sendPasswordResetEmail } from '../_lib/emailService.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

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
      let { email } = payload as any;

      if (!email) return res.status(400).json({ error: "O e-mail é obrigatório" });

      email = String(email).trim().toLowerCase();
      const user = await UserModel.findOne({ email });
      if (!user) {
        return res.status(404).json({ error: "Não encontramos nenhuma conta com este e-mail" });
      }

      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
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
          ? "Ambiente de teste: código gerado via Ethereal (SMTP não configurado no .env)."
          : "Código de verificação enviado para o seu e-mail! Verifique sua caixa de entrada e spam.",
        emailSent: true,
        isTestAccount: emailResult.isTestAccount,
        previewUrl: emailResult.previewUrl || undefined,
      });
    }

    res.setHeader('Allow', 'POST,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error(`[auth/forgot-password] Fatal Error:`, error);
    return res.status(500).json({
      error: 'Erro interno no servidor',
      details: error.message || 'Erro desconhecido',
    });
  }
}
