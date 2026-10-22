import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from '../_lib/transactions.js';
import { UserModel, authenticateToken } from '../_lib/auth.js';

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
      res.setHeader('Allow', 'GET,PUT,PATCH,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    if (method === 'GET') {
      const user = await UserModel.findById(userPayload.userId);
      if (!user) return res.status(404).json({ error: 'User not found' });
      return res.status(200).json({ user: user.toJSON() });
    }

    if (method === 'PUT' || method === 'PATCH') {
      const body: any = parseRequestBody(req.body);
      const { name, avatar, phone, bio, occupation } = body;
      const updateData: any = {};

      if (name !== undefined) updateData.name = typeof name === 'string' ? name.trim() : '';
      if (avatar !== undefined) updateData.avatar = typeof avatar === 'string' ? avatar : '';
      if (phone !== undefined) updateData.phone = typeof phone === 'string' ? phone.trim() : '';
      if (bio !== undefined) updateData.bio = typeof bio === 'string' ? bio.trim() : '';
      if (occupation !== undefined) updateData.occupation = typeof occupation === 'string' ? occupation.trim() : '';

      const user = await UserModel.findByIdAndUpdate(
        userPayload.userId,
        { $set: updateData },
        { new: true, runValidators: true }
      );

      if (!user) return res.status(404).json({ error: 'User not found' });

      return res.status(200).json({
        success: true,
        message: 'Perfil atualizado com sucesso!',
        user: user.toJSON(),
      });
    }

    res.setHeader('Allow', 'GET,PUT,PATCH,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error('[auth/profile] Fatal Error:', error);
    return res.status(500).json({
      error: 'Internal Server Error',
      details: error.message || 'Erro desconhecido no servidor',
    });
  }
}
