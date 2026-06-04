import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, getTransactionModel, parseRequestBody } from './_lib/transactions';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export default async function handler(req: IncomingMessage & { method?: string; body?: unknown }, res: ServerResponse & {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
} & VercelLikeResponse) {
  const TransactionModel = getTransactionModel();

  if (req.method === 'GET') {
    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    const transactions = await TransactionModel.find().sort({ date: -1 });
    return res.status(200).json(transactions);
  }

  if (req.method === 'POST') {
    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    const payload = parseRequestBody(req.body);
    const newTransaction = new TransactionModel(payload);
    const savedTransaction = await newTransaction.save();
    return res.status(201).json(savedTransaction);
  }

  return res.status(405).json({ error: 'Method not allowed' });
}