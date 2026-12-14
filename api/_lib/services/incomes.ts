import { IncomeModel } from '../models/finance.js';
import { migrateLegacyIncomes } from '../incomes.js';
import { createFinancialEntryServices } from './financialCrud.js';

const incomeCrud = createFinancialEntryServices({
  model: IncomeModel,
  entryType: 'income',
  syncDomain: 'incomes',
  invalidIdError: 'ID de receita inválido',
  notFoundError: 'Income not found or unauthorized',
  alreadyDeletedMessage: 'Income already deleted',
  deletedMessage: 'Income and its series deleted successfully',
  beforeList: migrateLegacyIncomes,
});

export const listIncomesService = incomeCrud.list;
export const getIncomeAttachmentService = incomeCrud.getAttachment;
export const createIncomeService = incomeCrud.create;
export const updateIncomeService = incomeCrud.update;
export const deleteIncomeService = incomeCrud.remove;
export const bulkImportIncomesService = incomeCrud.bulkImport;
export const bulkUpdateIncomesService = incomeCrud.bulkUpdate;
export const bulkDeleteIncomesService = incomeCrud.bulkDelete;
