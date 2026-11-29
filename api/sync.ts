import { connectDB } from './_lib/db.js';
import { authenticateToken } from './_lib/auth.js';
import {
  handleOptionsPreflight,
  sendInternalError,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from './_lib/http.js';
import { getSyncStateService } from './_lib/services.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  try {
    if (handleOptionsPreflight(req, res, 'GET,OPTIONS')) return;

    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const result = await getSyncStateService(userPayload);
    return res.status(result.status).json(result.body);
  } catch (error) {
    return sendInternalError(res, 'sync', error);
  }
}
