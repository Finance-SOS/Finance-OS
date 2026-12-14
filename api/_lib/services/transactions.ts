import { TransactionModel } from '../models/finance.js';
import { createFinancialEntryServices } from './financialCrud.js';

const transactionCrud = createFinancialEntryServices({
  model: TransactionModel,
  entryType: 'expense',
  syncDomain: 'transactions',
  extraFilter: { type: 'expense' },
  invalidIdError: 'ID de transação inválido',
  notFoundError: 'Transaction not found or unauthorized',
  alreadyDeletedMessage: 'Transaction already deleted',
  deletedMessage: 'Transaction and its series deleted successfully',
  skipImportItem: (obj) => obj.type === 'income',
});

export const listTransactionsService = transactionCrud.list;
export const getTransactionAttachmentService = transactionCrud.getAttachment;
export const createTransactionService = transactionCrud.create;
export const updateTransactionService = transactionCrud.update;
export const deleteTransactionService = transactionCrud.remove;
export const bulkImportTransactionsService = transactionCrud.bulkImport;
export const bulkUpdateTransactionsService = transactionCrud.bulkUpdate;
export const bulkDeleteTransactionsService = transactionCrud.bulkDelete;
