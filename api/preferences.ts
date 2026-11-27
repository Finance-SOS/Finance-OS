import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from './_lib/db.js';
import { PreferenceModel } from './_lib/models.js';
import { authenticateToken } from './_lib/auth.js';
import { seedInitialUserData } from './_lib/initialUserData.js';
import { sanitizePreferencesPayload } from './_lib/validators.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export default async function handler(
  req: IncomingMessage & { method?: string; body?: unknown },
  res: ServerResponse & {
    status: (code: number) => VercelLikeResponse;
    json: (data: unknown) => void;
  } & VercelLikeResponse
) {
  try {
    const method = (req.method || 'GET').toUpperCase();
    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'GET,PUT,POST,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    if (method === 'GET') {
      let prefs = await PreferenceModel.findOne({ userId: userPayload.userId }).lean();
      if (!prefs) {
        await seedInitialUserData(userPayload.userId);
        prefs = await PreferenceModel.findOne({ userId: userPayload.userId }).lean();
      }
      return res.status(200).json(prefs || {});
    }

    if (method === 'PUT' || method === 'POST') {
      const payload = parseRequestBody(req.body) || {};
      const sanitizedPrefs = sanitizePreferencesPayload(payload);

      const updated = await PreferenceModel.findOneAndUpdate(
        { userId: userPayload.userId },
        { $set: { userId: userPayload.userId, ...sanitizedPrefs } },
        { upsert: true, returnDocument: 'after' }
      );
      return res.status(200).json(updated);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
