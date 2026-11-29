import { connectDB, parseRequestBody } from './_lib/db.js';
import { authenticateToken } from './_lib/auth.js';
import {
  getQueryParam,
  handleOptionsPreflight,
  sendInternalError,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './_lib/http.js';
import {
  bulkDeleteIncomesService,
  bulkImportIncomesService,
  bulkUpdateIncomesService,
  createIncomeService,
  deleteIncomeService,
  listIncomesService,
  updateIncomeService,
} from './_lib/services.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  try {
    if (handleOptionsPreflight(req, res, 'GET,POST,PUT,PATCH,DELETE,OPTIONS')) return;

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const method = (req.method || 'GET').toUpperCase();
    const action = getQueryParam(req, 'action');
    const id = getQueryParam(req, 'id');
    const isBulkRoute = action === 'bulk' || (req.url || '').split('?')[0].endsWith('/bulk');

    if (isBulkRoute) {
      if (method === 'POST') {
        const result = await bulkImportIncomesService(userPayload.userId, parseRequestBody(req.body));
        return res.status(result.status).json(result.body);
      }
      if (method === 'PATCH' || method === 'PUT') {
        const result = await bulkUpdateIncomesService(userPayload.userId, parseRequestBody(req.body));
        return res.status(result.status).json(result.body);
      }
      if (method === 'DELETE') {
        const result = await bulkDeleteIncomesService(userPayload.userId, parseRequestBody(req.body));
        return res.status(result.status).json(result.body);
      }
      return res.status(405).json({ error: 'Method not allowed' });
    }

    if (method === 'GET') {
      const result = await listIncomesService(userPayload.userId);
      return res.status(result.status).json(result.body);
    }
    if (method === 'POST') {
      const result = await createIncomeService(userPayload.userId, parseRequestBody(req.body));
      return res.status(result.status).json(result.body);
    }
    if (method === 'PUT') {
      const result = await updateIncomeService(userPayload.userId, id, parseRequestBody(req.body));
      return res.status(result.status).json(result.body);
    }
    if (method === 'DELETE') {
      const result = await deleteIncomeService(userPayload.userId, id);
      return res.status(result.status).json(result.body);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    return sendInternalError(res, 'incomes', error);
  }
}
