import type { IncomingMessage, ServerResponse } from 'http';
import mongoose from 'mongoose';
import { connectDB, parseRequestBody } from './_lib/db.js';
import { TransactionModel } from './_lib/models.js';
import { sanitizeFinancialEntry } from './_lib/validators.js';
import { authenticateToken } from './_lib/auth.js';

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
      res.setHeader('Allow', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    const rawUrl = req.url || '';
    const isBulkRoute = rawUrl.includes('/bulk') || (req as any).query?.action === 'bulk';

    // Bulk operations: PATCH (update many), DELETE (delete many), POST (import/sync array)
    if (isBulkRoute) {
      const payload: any = parseRequestBody(req.body);

      if (method === 'PATCH' || method === 'PUT') {
        const ids: string[] = Array.isArray(payload.ids) ? payload.ids : [];
        const validIds = ids.filter((id) => mongoose.isValidObjectId(id));
        const sanitized = sanitizeFinancialEntry(payload.updates || {}, 'expense', { partial: true });
        if (sanitized.error) return res.status(400).json({ error: sanitized.error });
        if (validIds.length === 0) return res.status(200).json({ modifiedCount: 0 });

        const result = await TransactionModel.updateMany(
          { _id: { $in: validIds }, userId: userPayload.userId, type: { $ne: 'income' } },
          { $set: sanitized.data }
        );
        return res.status(200).json({ modifiedCount: result.modifiedCount });
      }

      if (method === 'DELETE') {
        const ids: string[] = Array.isArray(payload.ids) ? payload.ids : [];
        const validIds = ids.filter((id) => mongoose.isValidObjectId(id));
        if (validIds.length === 0) return res.status(200).json({ deletedCount: 0 });

        const txs = await TransactionModel.find({
          _id: { $in: validIds },
          userId: userPayload.userId,
        }).lean();

        const seriesIds = new Set<string>();
        txs.forEach((tx: any) => {
          const rec = tx.recurrence;
          const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);
          seriesIds.add(isSeriesId ? rec : tx._id.toString());
        });

        const seriesObjectIds = Array.from(seriesIds).filter((id) => mongoose.isValidObjectId(id));
        const resDel = await TransactionModel.deleteMany({
          userId: userPayload.userId,
          $or: [
            { _id: { $in: [...validIds, ...seriesObjectIds] } },
            { recurrence: { $in: Array.from(seriesIds) } },
          ],
        });
        return res.status(200).json({ deletedCount: resDel.deletedCount });
      }

      if (method === 'POST') {
        const items: any[] = Array.isArray(payload) ? payload : Array.isArray(payload.items) ? payload.items : [];
        const validDocs: any[] = [];
        for (const item of items) {
          if (item?.type === 'income') continue;
          const sanitized = sanitizeFinancialEntry(item, 'expense');
          if (!sanitized.error && sanitized.data) {
            validDocs.push({ ...sanitized.data, userId: userPayload.userId });
          }
        }
        if (validDocs.length > 0) {
          await TransactionModel.insertMany(validDocs, { ordered: false });
        }
        return res.status(201).json({ importedCount: validDocs.length });
      }
    }

    if (method === 'GET') {
      const transactions = await TransactionModel.find({
        userId: userPayload.userId,
        type: { $ne: 'income' },
      }).sort({ date: -1 });
      return res.status(200).json(transactions);
    }

    if (method === 'POST') {
      const payload = parseRequestBody(req.body);
      const sanitized = sanitizeFinancialEntry(payload, 'expense');
      if (sanitized.error) return res.status(400).json({ error: sanitized.error });

      const newTransaction = new TransactionModel({
        ...sanitized.data,
        userId: userPayload.userId,
      });

      const savedTransaction = await newTransaction.save();
      return res.status(201).json(savedTransaction);
    }

    if (method === 'DELETE') {
      const urlParts = rawUrl.split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'transactions' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(200).json({ message: 'Transaction deleted successfully (local)' });
      }

      const txToDelete = await TransactionModel.findOne({ _id: id, userId: userPayload.userId });
      if (txToDelete) {
        await TransactionModel.findOneAndDelete({ _id: id, userId: userPayload.userId });
        const rec = txToDelete.recurrence;
        const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);
        if (isSeriesId) {
          await TransactionModel.deleteMany({ recurrence: rec, userId: userPayload.userId });
          if (rec && mongoose.isValidObjectId(rec)) {
            await TransactionModel.findOneAndDelete({ _id: rec, userId: userPayload.userId });
          }
        } else {
          await TransactionModel.deleteMany({ recurrence: id, userId: userPayload.userId });
        }
      }
      return res.status(200).json({ message: 'Transaction deleted successfully' });
    }

    if (method === 'PUT') {
      const urlParts = rawUrl.split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'transactions' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid transaction id' });
      }

      const payload = parseRequestBody(req.body);
      const sanitized = sanitizeFinancialEntry(payload, 'expense', { partial: true });
      if (sanitized.error) return res.status(400).json({ error: sanitized.error });

      const updatedTransaction = await TransactionModel.findOneAndUpdate(
        { _id: id, userId: userPayload.userId },
        { $set: sanitized.data },
        { returnDocument: 'after' }
      );

      if (!updatedTransaction) {
        return res.status(404).json({ error: 'Transaction not found or unauthorized' });
      }

      return res.status(200).json(updatedTransaction);
    }

    res.setHeader('Allow', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error(`[transactions] Fatal Error:`, error);
    return res.status(500).json({
      error: 'Internal Server Error',
      details: error.message || 'Erro desconhecido no servidor',
    });
  }
}
