import { connectDB, parseRequestBody } from './_lib/db.js';
import { authenticateToken } from './_lib/auth.js';
import {
  getQueryParam,
  handleOptionsPreflight,
  safeDecodeURIComponent,
  sendInternalError,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './_lib/http.js';
import {
  deleteCategoryService,
  listCategoriesService,
  syncCategoriesService,
  upsertCategoryService,
} from './_lib/services.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  try {
    if (handleOptionsPreflight(req, res, 'GET,POST,DELETE,OPTIONS')) return;

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const method = (req.method || 'GET').toUpperCase();
    const action = getQueryParam(req, 'action');
    const isSyncRoute = action === 'sync' || (req.url || '').split('?')[0].endsWith('/sync');

    if (method === 'GET') {
      const result = await listCategoriesService(userPayload.userId);
      return res.status(result.status).json(result.body);
    }

    if (method === 'POST') {
      const payload = parseRequestBody(req.body);
      if (isSyncRoute || Array.isArray(payload) || Array.isArray(payload.categories)) {
        const result = await syncCategoriesService(userPayload.userId, payload);
        return res.status(result.status).json(result.body);
      }
      const result = await upsertCategoryService(userPayload.userId, payload);
      return res.status(result.status).json(result.body);
    }

    if (method === 'DELETE') {
      const categoryId = safeDecodeURIComponent(getQueryParam(req, 'categoryId'));
      const result = await deleteCategoryService(userPayload.userId, categoryId);
      return res.status(result.status).json(result.body);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    return sendInternalError(res, 'categories', error);
  }
}
