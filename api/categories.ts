import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from './_lib/transactions.js';
import { getCategoryModel } from './_lib/categories.js';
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
    const CategoryModel = getCategoryModel();
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'GET,POST,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    if (method === 'GET') {
      let categories = await CategoryModel.find({ userId: userPayload.userId }).sort({ order: 1, label: 1 }).lean();
      if (!categories || categories.length === 0) {
        await seedInitialUserData(userPayload.userId);
        categories = await CategoryModel.find({ userId: userPayload.userId }).sort({ order: 1, label: 1 }).lean();
      }
      const mapped = categories.map((c: any) => ({
        ...c,
        id: c.categoryId || c.id || c._id?.toString(),
      }));
      return res.status(200).json(mapped);
    }

    if (method === 'POST') {
      const payload: any = parseRequestBody(req.body);

      // Support bulk sync if 'categories' array is passed
      const list = Array.isArray(payload) ? payload : payload.categories;
      if (Array.isArray(list)) {
        if (list.length === 0) {
          return res.status(400).json({ error: 'Lista de categorias vazia ou formato inválido.' });
        }
        const bulkOps = list.map((cat: any, index: number) => {
          const categoryId = String(cat.id || cat.categoryId || cat.label).toLowerCase().trim().replace(/\s+/g, '_');
          return {
            updateOne: {
              filter: { userId: userPayload.userId, categoryId },
              update: {
                $set: {
                  userId: userPayload.userId,
                  categoryId,
                  label: cat.label || cat.id || categoryId,
                  color: cat.color || '#6b7280',
                  icon: cat.icon || undefined,
                  keywords: Array.isArray(cat.keywords) ? cat.keywords : undefined,
                  isDefault: Boolean(cat.isDefault),
                  order: index,
                },
              },
              upsert: true,
            },
          };
        });

        const result = await CategoryModel.bulkWrite(bulkOps);
        const sentCategoryIds = list.map((cat: any) =>
          String(cat.id || cat.categoryId || cat.label).toLowerCase().trim().replace(/\s+/g, '_')
        );
        await CategoryModel.deleteMany({
          userId: userPayload.userId,
          categoryId: { $nin: sentCategoryIds }
        });

        const count = await CategoryModel.countDocuments({ userId: userPayload.userId });
        return res.status(200).json({
          message: `${list.length} categorias sincronizadas com sucesso para a tabela do banco!`,
          upsertedCount: result.upsertedCount,
          totalCount: count,
        });
      }

      // Single category upsert
      const resolvedId = String(payload.categoryId || payload.id || payload.label)
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '_');

      const saved = await CategoryModel.findOneAndUpdate(
        { userId: userPayload.userId, categoryId: resolvedId },
        {
          userId: userPayload.userId,
          categoryId: resolvedId,
          label: payload.label || resolvedId,
          color: payload.color || '#6b7280',
          icon: payload.icon,
          keywords: payload.keywords,
          isDefault: Boolean(payload.isDefault),
        },
        { upsert: true, returnDocument: 'after' }
      );
      return res.status(201).json(saved);
    }

    if (method === 'DELETE') {
      const urlParts = (req.url || '').split('?')[0].split('/').filter(Boolean);
      const lastPart = urlParts[urlParts.length - 1];
      const rawId = (req as any).query?.categoryId || (req as any).query?.id || (lastPart && lastPart !== 'categories' ? decodeURIComponent(lastPart) : '');
      const categoryId = String(rawId || '').trim().toLowerCase();
      if (!categoryId) {
        return res.status(400).json({ error: 'categoryId is required' });
      }
      await CategoryModel.findOneAndDelete({ userId: userPayload.userId, categoryId });
      return res.status(200).json({ message: 'Category deleted from database successfully' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    console.error('[categories handler error]:', error);
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
