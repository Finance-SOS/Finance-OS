import type { IncomingMessage, ServerResponse } from 'http';
import mongoose from 'mongoose';
import { connectDB, parseRequestBody } from './_lib/transactions.js';
import { getIncomeModel, migrateLegacyIncomes } from './_lib/incomes.js';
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
    const IncomeModel = getIncomeModel();
    const method = (req.method || 'GET').toUpperCase();

    console.log(`[incomes] ${method} request received`);

    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    if (method === 'GET') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      await migrateLegacyIncomes(userPayload.userId);
      const incomes = await IncomeModel.find({ userId: userPayload.userId }).sort({ date: -1 });
      return res.status(200).json(incomes);
    }

    if (method === 'POST') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      const payload: any = parseRequestBody(req.body);
      const { _id, id, userId, ...rest } = payload;
      const newIncome = new IncomeModel({
        ...rest,
        userId: userPayload.userId,
        type: 'income',
        totalAmount: rest.totalAmount ?? rest.amount,
      });

      const savedIncome = await newIncome.save();
      return res.status(201).json(savedIncome);
    }

    if (method === 'DELETE') {
      const connected = await connectDB();
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'incomes' ? lastPart : null);

      if (!connected || !id || !mongoose.isValidObjectId(id)) {
        return res.status(200).json({ message: 'Income deleted successfully (local)' });
      }

      try {
        const incomeToDelete = await IncomeModel.findOne({ _id: id, userId: userPayload.userId });
        if (incomeToDelete) {
          await IncomeModel.findOneAndDelete({ _id: id, userId: userPayload.userId });
          const rec = incomeToDelete.recurrence;
          const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);
          if (isSeriesId) {
            await IncomeModel.deleteMany({ recurrence: rec, userId: userPayload.userId });
            if (rec && mongoose.isValidObjectId(rec)) {
              await IncomeModel.findOneAndDelete({ _id: rec, userId: userPayload.userId });
            }
          } else {
            await IncomeModel.deleteMany({ recurrence: id, userId: userPayload.userId });
          }
        }
        return res.status(200).json({ message: 'Income deleted successfully' });
      } catch (err) {
        return res.status(200).json({ message: 'Income deleted successfully (local)' });
      }
    }

    if (method === 'PUT') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'incomes' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid income id' });
      }

      const payload: any = parseRequestBody(req.body);
      const { _id, userId, ...updateData } = payload;
      const updatedIncome = await IncomeModel.findOneAndUpdate(
        { _id: id, userId: userPayload.userId },
        { ...updateData, type: 'income' },
        { returnDocument: 'after' }
      );

      if (!updatedIncome) {
        return res.status(404).json({ error: 'Income not found or unauthorized' });
      }

      return res.status(200).json(updatedIncome);
    }

    res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error(`[incomes] Fatal Error:`, error);
    return res.status(500).json({
      error: 'Internal Server Error',
      details: error.message || 'Erro desconhecido no servidor',
    });
  }
}
