import type { IncomingMessage, ServerResponse } from 'http';
import mongoose from 'mongoose';
import { connectDB, parseRequestBody } from './_lib/db.js';
import { NoteModel } from './_lib/models.js';
import { authenticateToken } from './_lib/auth.js';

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
      res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    if (method === 'GET') {
      const notes = await NoteModel.find({ userId: userPayload.userId }).sort({ pinned: -1, updatedAt: -1 }).lean();
      const mapped = notes.map((n: any) => ({
        ...n,
        id: n._id?.toString(),
      }));
      return res.status(200).json(mapped);
    }

    if (method === 'POST') {
      const payload: any = parseRequestBody(req.body);
      const newNote = new NoteModel({
        userId: userPayload.userId,
        title: payload.title || '',
        content: payload.content || '',
        color: payload.color || 'amber',
        pinned: Boolean(payload.pinned),
        category: payload.category || 'Geral',
      });
      const saved = await newNote.save();
      return res.status(201).json({
        ...saved.toObject(),
        id: saved._id.toString(),
      });
    }

    if (method === 'PUT') {
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'notes' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid note id' });
      }

      const payload: any = parseRequestBody(req.body);
      const { _id, userId, ...updateData } = payload;
      const updated = await NoteModel.findOneAndUpdate(
        { _id: id, userId: userPayload.userId },
        updateData,
        { returnDocument: 'after' }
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
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const id = (req as any).query?.id || (lastPart && lastPart !== 'notes' ? lastPart : null);

      if (!id || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({ error: 'Invalid note id' });
      }

      await NoteModel.findOneAndDelete({ _id: id, userId: userPayload.userId });
      return res.status(200).json({ message: 'Note deleted successfully' });
    }

    res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error('API /api/notes error:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
