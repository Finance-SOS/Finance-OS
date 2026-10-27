import type { IncomingMessage, ServerResponse } from 'http';
import mongoose from 'mongoose';
import { connectDB, parseRequestBody } from '../_lib/transactions.js';
import { authenticateToken } from '../_lib/auth.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

const noteSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, default: '' },
    content: { type: String, default: '' },
    color: { type: String, default: 'amber' },
    pinned: { type: Boolean, default: false },
    category: { type: String, default: 'Geral' },
  },
  { timestamps: true }
);

const NoteModel = mongoose.models.Note || mongoose.model('Note', noteSchema);

export default async function handler(
  req: IncomingMessage & {
    method?: string;
    body?: unknown;
    query?: { id?: string | string[] };
  },
  res: ServerResponse & {
    status: (code: number) => VercelLikeResponse;
    json: (data: unknown) => void;
  } & VercelLikeResponse
) {
  try {
    let id = Array.isArray(req.query?.id) ? req.query?.id[0] : req.query?.id;
    if (!id && req.url) {
      const parts = req.url.split('?')[0].split('/');
      const last = parts[parts.length - 1];
      if (last && last !== '[id]' && last !== 'notes') {
        id = last;
      }
    }
    const method = (req.method || 'GET').toUpperCase();

    if (!id) {
      return res.status(400).json({ error: 'Note id is required' });
    }

    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'PUT,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    if (method === 'PUT') {
      const payload: any = parseRequestBody(req.body);
      const { _id, userId, ...updateData } = payload;
      const updated = await NoteModel.findOneAndUpdate(
        { _id: id, userId: userPayload.userId },
        updateData,
        { new: true }
      );
      if (!updated) {
        return res.status(404).json({ error: 'Note not found' });
      }
      return res.status(200).json({
        ...updated.toObject(),
        id: updated._id.toString(),
      });
    }

    if (method === 'DELETE') {
      await NoteModel.findOneAndDelete({ _id: id, userId: userPayload.userId });
      return res.status(200).json({ message: 'Note deleted successfully' });
    }

    res.setHeader('Allow', 'PUT,DELETE,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error('API /api/notes/[id] error:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
