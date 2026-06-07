import type { IncomingMessage, ServerResponse } from 'http';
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
      res.setHeader('Allow', 'GET,POST,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: "Unauthorized" });

    if (method === 'GET') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      const transactions = await TransactionModel.find({ userId: userPayload.userId }).sort({ date: -1 });
      return res.status(200).json(transactions);
    }

    if (method === 'POST') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      const payload = parseRequestBody(req.body);
      const newTransaction = new TransactionModel({ ...payload, userId: userPayload.userId });
      
      const savedTransaction = await newTransaction.save();
      return res.status(201).json(savedTransaction);
    }

    res.setHeader('Allow', 'GET,POST,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });

  } catch (error: any) {
    console.error(`[transactions] Fatal Error:`, error);
    return res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Erro desconhecido no servidor' 
    });
  }
}