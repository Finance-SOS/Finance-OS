import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB } from '../_lib/transactions.js';
import { UserModel, authenticateToken } from '../_lib/auth.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export default async function handler(req: IncomingMessage & { method?: string; body?: unknown }, res: ServerResponse & {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
} & VercelLikeResponse) {
  try {
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'GET,OPTIONS');
      return res.status(204).json(null);
    }

    if (method === 'GET') {
      const userPayload = authenticateToken(req);
      if (!userPayload) return res.status(401).json({ error: "Unauthorized" });

      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      const user = await UserModel.findById(userPayload.userId);
      if (!user) return res.status(404).json({ error: "User not found" });

      return res.status(200).json({ user: user.toJSON() });
    }

    res.setHeader('Allow', 'GET,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });

  } catch (error: any) {
    console.error(`[auth/verify] Fatal Error:`, error);
    return res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Erro desconhecido no servidor' 
    });
  }
}