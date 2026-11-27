import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from './_lib/db.js';
import { AccountModel } from './_lib/models.js';
import { authenticateToken } from './_lib/auth.js';
import { seedInitialUserData } from './_lib/initialUserData.js';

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
      res.setHeader('Allow', 'GET,POST,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    if (method === 'GET') {
      let accounts = await AccountModel.find({ userId: userPayload.userId }).sort({ order: 1, label: 1 }).lean();
      if (!accounts || accounts.length === 0) {
        await seedInitialUserData(userPayload.userId);
        accounts = await AccountModel.find({ userId: userPayload.userId }).sort({ order: 1, label: 1 }).lean();
      }
      const mapped = accounts.map((a: any) => ({
        ...a,
        id: a.accountId || a.id || a._id?.toString(),
      }));
      return res.status(200).json(mapped);
    }

    if (method === 'POST') {
      const payload: any = parseRequestBody(req.body);
      const list = Array.isArray(payload) ? payload : payload.accounts;

      if (Array.isArray(list)) {
        if (list.length === 0) {
          return res.status(400).json({ error: 'Lista de contas bancárias inválida ou vazia' });
        }
        const bulkOps = list.map((acc: any, index: number) => {
          const accountId = String(acc.id || acc.accountId || acc.label).toLowerCase().trim().replace(/\s+/g, '_');
          return {
            updateOne: {
              filter: { userId: userPayload.userId, accountId },
              update: {
                $set: {
                  userId: userPayload.userId,
                  accountId,
                  label: acc.label || acc.id || accountId,
                  type: acc.type || 'checking',
                  color: acc.color || '#3b82f6',
                  institution: acc.institution,
                  isDefault: Boolean(acc.isDefault),
                  order: index,
                },
              },
              upsert: true,
            },
          };
        });

        const result = await AccountModel.bulkWrite(bulkOps);
        const sentAccountIds = list.map((acc: any) =>
          String(acc.id || acc.accountId || acc.label).toLowerCase().trim().replace(/\s+/g, '_')
        );
        await AccountModel.deleteMany({
          userId: userPayload.userId,
          accountId: { $nin: sentAccountIds },
        });

        const count = await AccountModel.countDocuments({ userId: userPayload.userId });
        return res.status(200).json({
          message: `${list.length} contas bancárias sincronizadas com sucesso!`,
          upsertedCount: result.upsertedCount,
          totalCount: count,
        });
      }

      const accountId = String(payload.accountId || payload.id || payload.label).toLowerCase().trim().replace(/\s+/g, '_');
      const saved = await AccountModel.findOneAndUpdate(
        { userId: userPayload.userId, accountId },
        {
          userId: userPayload.userId,
          accountId,
          label: payload.label || accountId,
          type: payload.type || 'checking',
          color: payload.color || '#3b82f6',
          institution: payload.institution,
          isDefault: Boolean(payload.isDefault),
        },
        { upsert: true, returnDocument: 'after' }
      );
      return res.status(201).json(saved);
    }

    if (method === 'DELETE') {
      const urlParts = (req.url || '').split('?')[0].split('/').filter(Boolean);
      const lastPart = urlParts[urlParts.length - 1];
      const rawId = (req as any).query?.accountId || (req as any).query?.id || (lastPart && lastPart !== 'accounts' ? decodeURIComponent(lastPart) : '');
      const accountId = String(rawId || '').trim().toLowerCase();
      if (!accountId) {
        return res.status(400).json({ error: 'accountId is required' });
      }
      await AccountModel.findOneAndDelete({ userId: userPayload.userId, accountId });
      return res.status(200).json({ message: 'Conta bancária excluída com sucesso do banco de dados' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
