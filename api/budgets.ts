import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from './_lib/db.js';
import { BudgetModel } from './_lib/models.js';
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
      res.setHeader('Allow', 'GET,POST,DELETE,OPTIONS');
      return res.status(204).json(null);
    }

    const userPayload = authenticateToken(req);
    if (!userPayload) return res.status(401).json({ error: 'Unauthorized' });

    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    if (method === 'GET') {
      const budgets = await BudgetModel.find({ userId: userPayload.userId }).lean();
      const budgetMap: Record<string, number> = {};
      budgets.forEach((b: any) => {
        if (b.categoryKey && Number(b.limitAmount) > 0) {
          budgetMap[b.categoryKey] = Number(b.limitAmount);
        }
      });
      return res.status(200).json({ budgets: budgetMap, items: budgets });
    }

    if (method === 'POST') {
      const payload: any = parseRequestBody(req.body) || {};
      const rawBudgets = payload.budgets !== undefined ? payload.budgets : payload;

      const entries = Array.isArray(rawBudgets)
        ? rawBudgets.map((b: any) => [b.categoryKey || b.category, Number(b.limitAmount || b.amount) || 0])
        : Object.entries(rawBudgets || {});

      const validEntries = entries.filter(([catKey, amount]: any) => catKey && Number(amount) > 0);

      const bulkOps = validEntries.map(([catKey, limitAmount]: any) => ({
        updateOne: {
          filter: { userId: userPayload.userId, categoryKey: String(catKey).trim().toLowerCase(), period: 'monthly' },
          update: {
            $set: {
              userId: userPayload.userId,
              categoryKey: String(catKey).trim().toLowerCase(),
              limitAmount: Number(limitAmount) || 0,
              period: 'monthly',
            },
          },
          upsert: true,
        },
      }));

      if (bulkOps.length > 0) {
        await BudgetModel.bulkWrite(bulkOps);
      }

      const sentBudgetKeys = validEntries.map(([catKey]: any) => String(catKey).trim().toLowerCase());
      await BudgetModel.deleteMany({
        userId: userPayload.userId,
        categoryKey: { $nin: sentBudgetKeys },
      });

      const totalCount = await BudgetModel.countDocuments({ userId: userPayload.userId });
      return res.status(200).json({
        message: `${validEntries.length} tetos orçamentários sincronizados com sucesso!`,
        totalCount,
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Internal server error' });
  }
}
