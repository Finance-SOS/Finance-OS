import type { IncomingMessage, ServerResponse } from 'http';
import mongoose from 'mongoose';
import { connectDB, parseRequestBody } from './_lib/transactions.js';
import { authenticateToken } from './_lib/auth.js';

import { seedInitialUserData } from './_lib/initialUserData.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export interface AccountDoc {
  userId: string;
  accountId: string;
  label: string;
  type?: string;
  color?: string;
  institution?: string;
  isDefault?: boolean;
  order?: number;
}

const accountSchema = new mongoose.Schema<AccountDoc>(
  {
    userId: { type: String, required: true, index: true },
    accountId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, default: 'checking' },
    color: { type: String, default: '#3b82f6' },
    institution: { type: String },
    isDefault: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);
accountSchema.index({ userId: 1, accountId: 1 }, { unique: true });

const AccountModel =
  (mongoose.models.Account as mongoose.Model<AccountDoc>) ||
  mongoose.model<AccountDoc>('Account', accountSchema);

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

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
