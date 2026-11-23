import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from './_lib/db.js';
import { FolderModel, TransactionModel, IncomeModel } from './_lib/models.js';
import { sanitizeFolderName } from './_lib/validators.js';
import { authenticateToken } from './_lib/auth.js';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

export default async function handler(
  req: IncomingMessage & { method?: string; body?: unknown; url?: string },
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

    const userId = userPayload.userId;

    if (method === 'GET') {
      const [storedFolders, txGroups, incGroups] = await Promise.all([
        FolderModel.find({ userId }).sort({ name: 1 }).lean(),
        TransactionModel.distinct('group', { userId, group: { $nin: [null, ''] } }),
        IncomeModel.distinct('group', { userId, group: { $nin: [null, ''] } }),
      ]);

      const map = new Map<string, { id?: string; name: string; color: string }>();
      storedFolders.forEach((f: any) => {
        if (f.name?.trim()) {
          map.set(f.name.trim(), { id: f._id?.toString(), name: f.name.trim(), color: f.color || '#6366f1' });
        }
      });
      [...txGroups, ...incGroups].forEach((g: any) => {
        const clean = typeof g === 'string' ? g.trim() : '';
        if (clean && !map.has(clean)) {
          map.set(clean, { name: clean, color: '#6366f1' });
        }
      });

      const list = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
      return res.status(200).json(list);
    }

    if (method === 'POST') {
      const payload = parseRequestBody(req.body);
      const name = sanitizeFolderName(payload.name);
      if (!name) return res.status(400).json({ error: 'Nome da pasta inválido' });

      const color = typeof payload.color === 'string' && payload.color.trim() ? payload.color.trim() : '#6366f1';
      const folder = await FolderModel.findOneAndUpdate(
        { userId, name },
        { $set: { userId, name, color } },
        { upsert: true, returnDocument: 'after' }
      );
      return res.status(201).json(folder);
    }

    if (method === 'PUT') {
      const payload = parseRequestBody(req.body);
      const oldName = sanitizeFolderName(payload.oldName);
      const newName = sanitizeFolderName(payload.newName);
      if (!oldName || !newName) {
        return res.status(400).json({ error: 'Informe o nome atual e o novo nome da pasta' });
      }

      const color = typeof payload.color === 'string' && payload.color.trim() ? payload.color.trim() : undefined;

      await Promise.all([
        FolderModel.findOneAndDelete({ userId, name: oldName }),
        FolderModel.findOneAndUpdate(
          { userId, name: newName },
          { $set: { userId, name: newName, ...(color ? { color } : {}) } },
          { upsert: true, returnDocument: 'after' }
        ),
        TransactionModel.updateMany({ userId, group: oldName }, { $set: { group: newName } }),
        IncomeModel.updateMany({ userId, group: oldName }, { $set: { group: newName } }),
      ]);

      return res.status(200).json({ oldName, newName, message: 'Pasta renomeada com sucesso' });
    }

    if (method === 'DELETE') {
      const payload = parseRequestBody(req.body);
      const urlParts = (req.url || '').split('?')[0].split('/');
      const lastPart = urlParts[urlParts.length - 1];
      const rawName =
        (req as any).query?.name ||
        payload.name ||
        (lastPart && lastPart !== 'folders' ? decodeURIComponent(lastPart) : null);

      const name = sanitizeFolderName(rawName);
      if (!name) return res.status(400).json({ error: 'Nome da pasta é obrigatório' });

      await Promise.all([
        FolderModel.deleteMany({ userId, name }),
        TransactionModel.updateMany({ userId, group: name }, { $set: { group: '' } }),
        IncomeModel.updateMany({ userId, group: name }, { $set: { group: '' } }),
      ]);

      return res.status(200).json({ message: 'Pasta excluída e desvinculada com sucesso' });
    }

    res.setHeader('Allow', 'GET,POST,PUT,DELETE,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error('[folders] Error:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
