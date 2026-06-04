import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, getTransactionModel, parseRequestBody } from '../_lib/transactions.js';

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
  const TransactionModel = getTransactionModel();
  const id = Array.isArray(req.query?.id) ? req.query?.id[0] : req.query?.id;
  const method = (req.method || 'GET').toUpperCase();

  if (!id) {
    return res.status(400).json({ error: 'Transaction id is required' });
  }

  if (method === 'OPTIONS') {
    res.setHeader('Allow', 'PUT,DELETE,OPTIONS');
    return res.status(204).json(null);
  }

  const connected = await connectDB();
  if (!connected) {
    return res.status(503).json({ error: 'Database not connected' });
  }

  if (method === 'PUT') {
    const payload = parseRequestBody(req.body);
    const updatedTransaction = await TransactionModel.findByIdAndUpdate(id, payload, { new: true });

    if (!updatedTransaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    return res.status(200).json(updatedTransaction);
  }

  if (method === 'DELETE') {
    const deletedTransaction = await TransactionModel.findByIdAndDelete(id);

    if (!deletedTransaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    return res.status(200).json({ message: 'Transaction deleted successfully' });
  }

  res.setHeader('Allow', 'PUT,DELETE,OPTIONS');
  return res.status(405).json({ error: 'Method not allowed' });
}