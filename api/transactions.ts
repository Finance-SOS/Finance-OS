import type { IncomingMessage, ServerResponse } from 'http';
import mongoose from 'mongoose';
import { connectDB, getTransactionModel, parseRequestBody } from './_lib/transactions.js';
import { authenticateToken } from './_lib/auth.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export default async function handler(req: IncomingMessage & { method?: string; body?: unknown }, res: ServerResponse & {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
} & VercelLikeResponse) {
  try {
    const TransactionModel = getTransactionModel();
    const method = (req.method || 'GET').toUpperCase();

    console.log(`[transactions] ${method} request received`);

    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: "Unauthorized" });

    if (method === 'GET') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      const transactions = await TransactionModel.find({
        userId: userPayload.userId,
        type: { $ne: 'income' },
      }).sort({ date: -1 });
      return res.status(200).json(transactions);
    }

    if (method === 'POST') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      const payload: any = parseRequestBody(req.body);
      const { _id, id, userId, ...rest } = payload;
      const newTransaction = new TransactionModel({
        ...rest,
        userId: userPayload.userId,
        type: 'expense',
      });
      
      const savedTransaction = await newTransaction.save();
      return res.status(201).json(savedTransaction);
    }

    if (method === 'DELETE') {
      const connected = await connectDB();
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'transactions' ? lastPart : null);

      if (!connected || !id || !mongoose.isValidObjectId(id)) {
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
            if (rec && mongoose.isValidObjectId(rec)) {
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

    if (method === 'PUT') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'transactions' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid transaction id' });
      }

      const payload: any = parseRequestBody(req.body);
      const { _id, userId, ...updateData } = payload;
      const updatedTransaction = await TransactionModel.findOneAndUpdate(
        { _id: id, userId: userPayload.userId },
        updateData,
        { returnDocument: 'after' }
      );

      if (!updatedTransaction) {
        return res.status(404).json({ error: 'Transaction not found or unauthorized' });
      }

      return res.status(200).json(updatedTransaction);
    }

    res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });

  } catch (error: any) {
    console.error(`[transactions] Fatal Error:`, error);
    return res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Erro desconhecido no servidor' 
    });
  }
}