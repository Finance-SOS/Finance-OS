import { connectDB, parseRequestBody, isDBConnected } from './db.js';
import { TransactionModel, type TransactionDoc } from './models.js';

export type Transaction = TransactionDoc;
export { connectDB, parseRequestBody, isDBConnected, TransactionModel };

export function getTransactionModel() {
  return TransactionModel;
}
