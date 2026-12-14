import { parseRequestBody } from './_lib/db.js';
import {
  getQueryParam,
  handleOptionsPreflight,
  requireAuthenticatedSession,
  sendInternalError,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './_lib/http.js';
import {
  bulkDeleteTransactionsService,
  bulkImportTransactionsService,
  bulkUpdateTransactionsService,
  createTransactionService,
  deleteTransactionService,
  getTransactionAttachmentService,
  listTransactionsService,
  updateTransactionService,
} from './_lib/services/transactions.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  try {
    if (handleOptionsPreflight(req, res, 'GET,POST,PUT,PATCH,DELETE,OPTIONS')) return;

    const userPayload = await requireAuthenticatedSession(req, res, { bucket: 'api:transactions' });
    if (!userPayload) return;

    const method = (req.method || 'GET').toUpperCase();
    const action = getQueryParam(req, 'action');
    const id = getQueryParam(req, 'id');
    const isBulkRoute = action === 'bulk' || (req.url || '').split('?')[0].endsWith('/bulk');

    if (isBulkRoute) {
      if (method === 'POST') {
        const result = await bulkImportTransactionsService(userPayload.userId, parseRequestBody(req.body));
        return res.status(result.status).json(result.body);
      }
      if (method === 'PATCH' || method === 'PUT') {
        const result = await bulkUpdateTransactionsService(userPayload.userId, parseRequestBody(req.body));
        return res.status(result.status).json(result.body);
      }
      if (method === 'DELETE') {
        const result = await bulkDeleteTransactionsService(userPayload.userId, parseRequestBody(req.body));
        return res.status(result.status).json(result.body);
      }
      return res.status(405).json({ error: 'Method not allowed' });
    }

    if (method === 'GET') {
      if (id && getQueryParam(req, 'includeAttachment') === '1') {
        const result = await getTransactionAttachmentService(userPayload.userId, id);
        return res.status(result.status).json(result.body);
      }
      const result = await listTransactionsService(userPayload.userId);
      return res.status(result.status).json(result.body);
    }
    if (method === 'POST') {
      const result = await createTransactionService(userPayload.userId, parseRequestBody(req.body));
      return res.status(result.status).json(result.body);
    }
    if (method === 'PUT') {
      const result = await updateTransactionService(userPayload.userId, id, parseRequestBody(req.body));
      return res.status(result.status).json(result.body);
    }
    if (method === 'DELETE') {
      const result = await deleteTransactionService(userPayload.userId, id);
      return res.status(result.status).json(result.body);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    return sendInternalError(res, 'transactions', error);
  }
}
