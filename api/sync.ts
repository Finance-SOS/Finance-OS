import {
  handleOptionsPreflight,
  requireAuthenticatedSession,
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

    const userPayload = await requireAuthenticatedSession(req, res, {
      bucket: 'api:sync',
      maxRequests: 360,
    });
    if (!userPayload) return;

    const result = await getSyncStateService(userPayload);
    return res.status(result.status).json(result.body);
  } catch (error) {
    return sendInternalError(res, 'sync', error);
  }
}
