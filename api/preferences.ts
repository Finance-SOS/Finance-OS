import { connectDB, parseRequestBody } from './_lib/db.js';
import { authenticateToken } from './_lib/auth.js';
import {
  handleOptionsPreflight,
  sendInternalError,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './_lib/http.js';
import {
  getPreferencesService,
  updatePreferencesService,
} from './_lib/services.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  try {
    if (handleOptionsPreflight(req, res, 'GET,POST,PUT,OPTIONS')) return;

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET') {
      const result = await getPreferencesService(userPayload.userId);
      return res.status(result.status).json(result.body);
    }

    if (method === 'PUT' || method === 'POST') {
      const result = await updatePreferencesService(userPayload.userId, parseRequestBody(req.body));
      return res.status(result.status).json(result.body);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    return sendInternalError(res, 'preferences', error);
  }
}
