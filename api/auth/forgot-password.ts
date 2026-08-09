import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from '../_lib/transactions.js';
import { UserModel } from '../_lib/auth.js';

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
        return res.status(503).json({ error: 'Banco de dados desconectado. Conecte o MongoDB para utilizar esta função.' });
      }

      const payload = parseRequestBody(req.body);
      let { email } = payload as any;

      if (!email) {
        return res.status(400).json({ error: 'E-mail é obrigatório' });
      }

      email = String(email).trim().toLowerCase();

      // Generate a 6-digit verification code (expires in 15 minutes)
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

      const user = await UserModel.findOneAndUpdate(
        { email },
        { resetCode: code, resetCodeExpires: expires },
        { new: true }
      );

      if (!user) {
        return res.status(404).json({ error: 'Nenhuma conta foi encontrada com este e-mail' });
      }

      console.log(`🔑 Verification code for ${email}: ${code}`);

      return res.status(200).json({
        message: 'Código de verificação de 6 dígitos gerado com sucesso!',
        code: code,
      });
    }

    res.setHeader('Allow', 'POST,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error(`[auth/forgot-password] Fatal Error:`, error);
    return res.status(500).json({
      error: 'Falha ao processar solicitação de recuperação de senha',
      details: error.message || 'Erro desconhecido no servidor',
    });
  }
}
