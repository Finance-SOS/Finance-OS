import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, getTransactionModel, parseRequestBody } from './_lib/transactions.js';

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

    if (method === 'GET') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      // Se der erro no find(), vai cair no catch abaixo
      const transactions = await TransactionModel.find().sort({ date: -1 });
      return res.status(200).json(transactions);
    }

    if (method === 'POST') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      const payload = parseRequestBody(req.body);
      const newTransaction = new TransactionModel(payload);
      
      // Se der erro no save() (ex: validação ou timeout), vai cair no catch abaixo
      const savedTransaction = await newTransaction.save();
      return res.status(201).json(savedTransaction);
    }

    res.setHeader('Allow', 'GET,POST,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });

  } catch (error: any) {
    // CAPTURA O ERRO FATAL AQUI
    console.error(`[transactions] Fatal Error:`, error);
    return res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Erro desconhecido no servidor' 
    });
  }
}