import { Router } from 'express';
import mongoose from 'mongoose';
import { connectDB } from '../../api/_lib/db.js';
import { TransactionModel } from '../../api/_lib/models.js';
import { sanitizeFinancialEntry } from '../../api/_lib/validators.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();
router.use(authenticateToken);

router.get('/', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const transactions = await TransactionModel.find({
      userId: req.user.userId,
      type: { $ne: 'income' },
    }).sort({ date: -1 }).lean();

    const mapped = transactions.map((t: any) => ({
      ...t,
      type: 'expense',
      id: t.id || t._id?.toString(),
    }));
    res.json(mapped);
  } catch {
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

router.post('/bulk', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const items: any[] = Array.isArray(req.body) ? req.body : Array.isArray(req.body?.items) ? req.body.items : [];
    const validDocs: any[] = [];
    for (const item of items) {
      if (item?.type === 'income') continue;
      const sanitized = sanitizeFinancialEntry(item, 'expense');
      if (!sanitized.error && sanitized.data) {
        validDocs.push({ ...sanitized.data, userId: req.user.userId });
      }
    }
    if (validDocs.length > 0) {
      await TransactionModel.insertMany(validDocs, { ordered: false });
    }
    res.status(201).json({ importedCount: validDocs.length });
  } catch {
    res.status(500).json({ error: 'Failed to import transactions' });
  }
});

router.patch('/bulk', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const validIds = ids.filter((id) => mongoose.isValidObjectId(id));
    const sanitized = sanitizeFinancialEntry(req.body?.updates || {}, 'expense', { partial: true });
    if (sanitized.error) return res.status(400).json({ error: sanitized.error });
    if (validIds.length === 0) return res.json({ modifiedCount: 0 });

    const result = await TransactionModel.updateMany(
      { _id: { $in: validIds }, userId: req.user.userId, type: { $ne: 'income' } },
      { $set: sanitized.data }
    );
    res.json({ modifiedCount: result.modifiedCount });
  } catch {
    res.status(500).json({ error: 'Failed to bulk update transactions' });
  }
});

router.delete('/bulk', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const validIds = ids.filter((id) => mongoose.isValidObjectId(id));
    if (validIds.length === 0) return res.json({ deletedCount: 0 });

    const txs = await TransactionModel.find({
      _id: { $in: validIds },
      userId: req.user.userId,
    }).lean();

    const seriesIds = new Set<string>();
    txs.forEach((tx: any) => {
      const rec = tx.recurrence;
      const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);
      seriesIds.add(isSeriesId ? rec : tx._id.toString());
    });

    const seriesObjectIds = Array.from(seriesIds).filter((id) => mongoose.isValidObjectId(id));
    const resDel = await TransactionModel.deleteMany({
      userId: req.user.userId,
      $or: [
        { _id: { $in: [...validIds, ...seriesObjectIds] } },
        { recurrence: { $in: Array.from(seriesIds) } },
      ],
    });
    res.json({ deletedCount: resDel.deletedCount });
  } catch {
    res.status(500).json({ error: 'Failed to bulk delete transactions' });
  }
});

router.post('/', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const sanitized = sanitizeFinancialEntry(req.body || {}, 'expense');
    if (sanitized.error) return res.status(400).json({ error: sanitized.error });

    const newTx = new TransactionModel({ ...sanitized.data, userId: req.user.userId });
    const savedTx = await newTx.save();
    res.status(201).json({
      ...savedTx.toObject(),
      type: 'expense',
      id: savedTx._id.toString(),
    });
  } catch {
    res.status(500).json({ error: 'Failed to add transaction' });
  }
});

router.put('/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'ID de transação inválido' });
    }

    const sanitized = sanitizeFinancialEntry(req.body || {}, 'expense', { partial: true });
    if (sanitized.error) return res.status(400).json({ error: sanitized.error });

    const updatedTx = await TransactionModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: sanitized.data },
      { returnDocument: 'after' }
    );
    if (!updatedTx) {
      return res.status(404).json({ error: 'Transaction not found or unauthorized' });
    }
    res.json({
      ...updatedTx.toObject(),
      type: 'expense',
      id: updatedTx._id.toString(),
    });
  } catch {
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

router.delete('/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Database not connected' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'ID de transação inválido' });
    }

    const txToDelete = await TransactionModel.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!txToDelete) {
      return res.json({ message: 'Transaction already deleted' });
    }

    await TransactionModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });

    const rec = txToDelete.recurrence;
    const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);

    if (isSeriesId) {
      await TransactionModel.deleteMany({ recurrence: rec, userId: req.user.userId });
      if (mongoose.isValidObjectId(rec)) {
        await TransactionModel.findOneAndDelete({ _id: rec, userId: req.user.userId });
      }
    } else {
      await TransactionModel.deleteMany({ recurrence: req.params.id, userId: req.user.userId });
    }

    return res.json({ message: 'Transaction and its series deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/transactions/:id error:', error);
    return res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

export default router;
