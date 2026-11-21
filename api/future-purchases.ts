import type { IncomingMessage, ServerResponse } from 'http';
import mongoose from 'mongoose';
import { connectDB, parseRequestBody } from './_lib/transactions.js';
import { authenticateToken } from './_lib/auth.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export interface FuturePurchaseDoc {
  userId: string;
  title: string;
  amount: number;
  installments: number;
  targetDate: string;
  category: string;
  account?: string;
  priority: 'high' | 'medium' | 'low';
  status: 'planned' | 'postponed' | 'purchased';
  includeInSimulation: boolean;
  notes?: string;
  link?: string;
}

const futurePurchaseSchema = new mongoose.Schema<FuturePurchaseDoc>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, default: 0 },
    installments: { type: Number, default: 1 },
    targetDate: { type: String, required: true },
    category: { type: String, default: 'outros' },
    account: { type: String, default: 'cartao_credito' },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    status: { type: String, enum: ['planned', 'postponed', 'purchased'], default: 'planned' },
    includeInSimulation: { type: Boolean, default: true },
    notes: { type: String, default: '' },
    link: { type: String, default: '' },
  },
  { timestamps: true }
);

futurePurchaseSchema.index({ userId: 1, targetDate: 1, priority: 1 });

const FuturePurchaseModel =
  (mongoose.models.FuturePurchase as mongoose.Model<FuturePurchaseDoc>) ||
  mongoose.model<FuturePurchaseDoc>('FuturePurchase', futurePurchaseSchema);

export default async function handler(
  req: IncomingMessage & { method?: string; body?: unknown; url?: string },
  res: ServerResponse & {
    status: (code: number) => VercelLikeResponse;
    json: (data: unknown) => void;
  } & VercelLikeResponse
) {
  try {
    const method = (req.method || 'GET').toUpperCase();
    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    if (method === 'GET') {
      const items = await FuturePurchaseModel.find({ userId: userPayload.userId })
        .sort({ targetDate: 1, createdAt: -1 })
        .lean();
      const mapped = items.map((item: any) => ({
        ...item,
        id: item._id?.toString(),
      }));
      return res.status(200).json(mapped);
    }

    if (method === 'POST') {
      const payload: any = parseRequestBody(req.body);
      const newItem = new FuturePurchaseModel({
        userId: userPayload.userId,
        title: String(payload.title || 'Compra Planejada').trim(),
        amount: Number(payload.amount) || 0,
        installments: Math.max(1, Number(payload.installments) || 1),
        targetDate: payload.targetDate || new Date().toISOString().split('T')[0],
        category: payload.category || 'outros',
        account: payload.account || 'cartao_credito',
        priority: payload.priority || 'medium',
        status: payload.status || 'planned',
        includeInSimulation: payload.includeInSimulation !== undefined ? Boolean(payload.includeInSimulation) : true,
        notes: payload.notes || '',
        link: payload.link || '',
      });
      const saved = await newItem.save();
      return res.status(201).json({
        ...saved.toObject(),
        id: saved._id.toString(),
      });
    }

    if (method === 'PUT') {
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'future-purchases' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid FuturePurchase id' });
      }

      const payload: any = parseRequestBody(req.body);
      const { _id, userId, ...updateData } = payload;
      const updated = await FuturePurchaseModel.findOneAndUpdate(
        { _id: id, userId: userPayload.userId },
        updateData,
        { returnDocument: 'after' }
      );
      if (!updated) {
        return res.status(404).json({ error: 'Item not found' });
      }
      return res.status(200).json({
        ...updated.toObject(),
        id: updated._id.toString(),
      });
    }

    if (method === 'DELETE') {
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'future-purchases' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid FuturePurchase id' });
      }

      await FuturePurchaseModel.findOneAndDelete({ _id: id, userId: userPayload.userId });
      return res.status(200).json({ message: 'Future purchase deleted successfully' });
    }

    res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error('API /api/future-purchases error:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}

