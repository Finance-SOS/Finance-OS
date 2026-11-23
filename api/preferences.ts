import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from './_lib/db.js';
import { PreferenceModel } from './_lib/models.js';
import { authenticateToken } from './_lib/auth.js';
import { seedInitialUserData } from './_lib/initialUserData.js';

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
      const payload: any = parseRequestBody(req.body) || {};
      const {
        currency,
        privacyMode,
        accentTheme,
        animatedBg,
        reminderDays,
        sessionTimeoutMinutes,
        sessionWarningSeconds,
        maxSessionHours,
      } = payload;

      const updateFields: Record<string, any> = { userId: userPayload.userId };
      if (currency !== undefined) updateFields.currency = currency;
      if (privacyMode !== undefined) updateFields.privacyMode = Boolean(privacyMode);
      if (accentTheme !== undefined) updateFields.accentTheme = accentTheme;
      if (animatedBg !== undefined) updateFields.animatedBg = Boolean(animatedBg);
      if (reminderDays !== undefined) updateFields.reminderDays = Number(reminderDays);
      if (sessionTimeoutMinutes !== undefined) updateFields.sessionTimeoutMinutes = Number(sessionTimeoutMinutes);
      if (sessionWarningSeconds !== undefined) updateFields.sessionWarningSeconds = Number(sessionWarningSeconds);
      if (maxSessionHours !== undefined) updateFields.maxSessionHours = Number(maxSessionHours);

      const updated = await PreferenceModel.findOneAndUpdate(
        { userId: userPayload.userId },
        { $set: updateFields },
        { upsert: true, returnDocument: 'after' }
      );
      return res.status(200).json(updated);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
