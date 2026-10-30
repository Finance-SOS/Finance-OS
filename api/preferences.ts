import type { IncomingMessage, ServerResponse } from 'http';
import mongoose from 'mongoose';
import { connectDB, parseRequestBody } from './_lib/transactions.js';
import { authenticateToken } from './_lib/auth.js';

import { seedInitialUserData } from './_lib/initialUserData.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export interface UserPreferencesDoc {
  userId: string;
  currency?: string;
  privacyMode?: boolean;
  accentTheme?: string;
  animatedBg?: boolean;
  reminderDays?: number;
  sessionTimeoutMinutes?: number;
  sessionWarningSeconds?: number;
  maxSessionHours?: number;
}

const preferenceSchema = new mongoose.Schema<UserPreferencesDoc>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    currency: { type: String, default: 'BRL' },
    privacyMode: { type: Boolean, default: false },
    accentTheme: { type: String, default: 'indigo' },
    animatedBg: { type: Boolean, default: true },
    reminderDays: { type: Number, default: 3 },
    sessionTimeoutMinutes: { type: Number, default: 30 },
    sessionWarningSeconds: { type: Number, default: 60 },
    maxSessionHours: { type: Number, default: 168 },
  },
  { timestamps: true }
);

const PreferenceModel =
  (mongoose.models.Preference as mongoose.Model<UserPreferencesDoc>) ||
  mongoose.model<UserPreferencesDoc>('Preference', preferenceSchema);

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
