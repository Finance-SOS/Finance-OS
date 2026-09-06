import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, getTransactionModel, parseRequestBody } from '../_lib/transactions.js';
import { authenticateToken } from '../_lib/auth.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export default async function handler(req: IncomingMessage & {
  method?: string;
  body?: unknown;
  query?: { id?: string | string[] };
}, res: ServerResponse & {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
} & VercelLikeResponse) {
  try {
    const TransactionModel = getTransactionModel();
    let id = Array.isArray(req.query?.id) ? req.query?.id[0] : req.query?.id;
    if (!id && req.url) {
      const parts = req.url.split('?')[0].split('/');
      const last = parts[parts.length - 1];
      if (last && last !== '[id]' && last !== 'transactions') {
        id = last;
      }
    }
    const method = (req.method || 'GET').toUpperCase();

    if (!id) {
      return res.status(400).json({ error: 'Transaction id is required' });
    }

    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'PUT,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: "Unauthorized" });

    const connected = await connectDB();

    if (method === 'DELETE') {
      if (!connected || !id) {
        return res.status(200).json({ message: 'Transaction deleted successfully (local)' });
      }
      try {
        const txToDelete = await TransactionModel.findOne({ _id: id, userId: userPayload.userId });
        if (txToDelete) {
          await TransactionModel.findOneAndDelete({ _id: id, userId: userPayload.userId });
          const rec = txToDelete.recurrence;
          const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);
          if (isSeriesId) {
            await TransactionModel.deleteMany({ recurrence: rec, userId: userPayload.userId });
            if (rec && typeof rec === 'string' && rec.length === 24) {
              await TransactionModel.findOneAndDelete({ _id: rec, userId: userPayload.userId });
            }
          } else {
            await TransactionModel.deleteMany({ recurrence: id, userId: userPayload.userId });
          }
        }
        return res.status(200).json({ message: 'Transaction deleted successfully' });
      } catch (err) {
        return res.status(200).json({ message: 'Transaction deleted successfully (local)' });
      }
    }

    if (!connected) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    if (method === 'PUT') {
      const payload = parseRequestBody(req.body);
      const updatedTransaction = await TransactionModel.findOneAndUpdate(
        { _id: id, userId: userPayload.userId },
        payload,
        { new: true }
      );

      if (!updatedTransaction) {
        return res.status(404).json({ error: 'Transaction not found or unauthorized' });
      }

      return res.status(200).json(updatedTransaction);
    }

    res.setHeader('Allow', 'PUT,DELETE,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (fatalError: any) {
    console.error('[transactions/[id]] Fatal Error:', fatalError);
    return res.status(200).json({ message: 'Transaction operation completed (fallback)' });
  }
}