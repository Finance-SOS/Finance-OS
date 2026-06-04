import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, getTransactionModel, parseRequestBody } from '../_lib/transactions';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export default async function handler(req: IncomingMessage & { method?: string; body?: unknown }, res: ServerResponse & {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
} & VercelLikeResponse) {
  const TransactionModel = getTransactionModel();
  const method = (req.method || 'GET').toUpperCase();

  console.log(`[transactions] ${method} request received`);

  if (method === 'OPTIONS') {
    res.setHeader('Allow', 'GET,POST,OPTIONS');
    return res.status(204).json(null);
  }

  if (method === 'GET') {
    const connected = await connectDB();
    if (!connected) {
      console.warn('[transactions] GET aborted: database not connected');
      return res.status(503).json({ error: 'Database not connected' });
    }

    const transactions = await TransactionModel.find().sort({ date: -1 });
    console.log(`[transactions] GET returned ${transactions.length} documents`);
    return res.status(200).json(transactions);
  }

  if (method === 'POST') {
    const connected = await connectDB();
    if (!connected) {
      console.warn('[transactions] POST aborted: database not connected');
      return res.status(503).json({ error: 'Database not connected' });
    }

    const payload = parseRequestBody(req.body);
    const newTransaction = new TransactionModel(payload);
    const savedTransaction = await newTransaction.save();
    console.log(`[transactions] POST saved transaction ${savedTransaction.id}`);
    return res.status(201).json(savedTransaction);
  }

  console.warn(`[transactions] unsupported method: ${method}`);
  res.setHeader('Allow', 'GET,POST,OPTIONS');
  return res.status(405).json({ error: 'Method not allowed' });
}