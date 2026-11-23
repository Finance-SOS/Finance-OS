import type { IncomingMessage, ServerResponse } from 'http';
import mongoose from 'mongoose';
import { connectDB, parseRequestBody } from './_lib/db.js';
import { SavingsGoalModel } from './_lib/models.js';
import { sanitizeSavingsBlocks } from './_lib/validators.js';
import { authenticateToken } from './_lib/auth.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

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
      const items = await SavingsGoalModel.find({ userId: userPayload.userId })
        .sort({ createdAt: -1 })
        .lean();
      const mapped = items.map((item: any) => ({
        ...item,
        id: item._id?.toString(),
      }));
      return res.status(200).json(mapped);
    }

    if (method === 'POST') {
      const payload: any = parseRequestBody(req.body);
      const blocks = sanitizeSavingsBlocks(payload.blocks);
      const computedTarget = blocks.reduce((sum, b) => sum + b.amount, 0);

      const newGoal = new SavingsGoalModel({
        userId: userPayload.userId,
        title: String(payload.title || 'Meta de Economia').trim(),
        description: String(payload.description || '').trim(),
        templateId: String(payload.templateId || 'custom'),
        color: String(payload.color || '#10b981'),
        icon: String(payload.icon || 'PiggyBank'),
        targetAmount: Number(payload.targetAmount) || Number(computedTarget.toFixed(2)),
        blocks,
      });
      const saved = await newGoal.save();
      return res.status(201).json({
        ...saved.toObject(),
        id: saved._id.toString(),
      });
    }

    if (method === 'PUT') {
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'savings-goals' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid SavingsGoal id' });
      }

      const payload: any = parseRequestBody(req.body);
      const updateData: Record<string, unknown> = {};

      if (payload.title !== undefined) updateData.title = String(payload.title).trim();
      if (payload.description !== undefined) updateData.description = String(payload.description).trim();
      if (payload.templateId !== undefined) updateData.templateId = String(payload.templateId);
      if (payload.color !== undefined) updateData.color = String(payload.color);
      if (payload.icon !== undefined) updateData.icon = String(payload.icon);
      if (payload.blocks !== undefined) {
        const blocks = sanitizeSavingsBlocks(payload.blocks);
        updateData.blocks = blocks;
        updateData.targetAmount = Number(
          (payload.targetAmount !== undefined
            ? Number(payload.targetAmount)
            : blocks.reduce((sum, b) => sum + b.amount, 0)
          ).toFixed(2)
        );
      } else if (payload.targetAmount !== undefined) {
        updateData.targetAmount = Number(payload.targetAmount) || 0;
      }

      const updated = await SavingsGoalModel.findOneAndUpdate(
        { _id: id, userId: userPayload.userId },
        { $set: updateData },
        { returnDocument: 'after' }
      );
      if (!updated) {
        return res.status(404).json({ error: 'Savings goal not found' });
      }
      return res.status(200).json({
        ...updated.toObject(),
        id: updated._id.toString(),
      });
    }

    if (method === 'DELETE') {
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'savings-goals' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid SavingsGoal id' });
      }

      await SavingsGoalModel.findOneAndDelete({ _id: id, userId: userPayload.userId });
      return res.status(200).json({ message: 'Savings goal deleted successfully' });
    }

    res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error('API /api/savings-goals error:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
