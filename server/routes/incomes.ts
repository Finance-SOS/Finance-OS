import { Router } from 'express';
import mongoose from 'mongoose';
import { connectDB } from '../../api/_lib/db.js';
import { IncomeModel } from '../../api/_lib/models.js';
import { migrateLegacyIncomes } from '../../api/_lib/incomes.js';
import { sanitizeFinancialEntry } from '../../api/_lib/validators.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();
router.use(authenticateToken);

router.get('/', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    await migrateLegacyIncomes(req.user.userId);
    const incomes = await IncomeModel.find({ userId: req.user.userId }).sort({ date: -1 }).lean();
    const mapped = incomes.map((inc: any) => ({
      ...inc,
      type: 'income',
      id: inc.id || inc._id?.toString(),
    }));
    res.json(mapped);
  } catch {
    res.status(500).json({ error: 'Failed to fetch incomes' });
  }
});

router.post('/bulk', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const items: any[] = Array.isArray(req.body) ? req.body : Array.isArray(req.body?.items) ? req.body.items : [];
    const validDocs: any[] = [];
    for (const item of items) {
      const sanitized = sanitizeFinancialEntry(item, 'income');
      if (!sanitized.error && sanitized.data) {
        validDocs.push({ ...sanitized.data, userId: req.user.userId });
      }
    }
    if (validDocs.length > 0) {
      await IncomeModel.insertMany(validDocs, { ordered: false });
    }
    res.status(201).json({ importedCount: validDocs.length });
  } catch {
    res.status(500).json({ error: 'Failed to import incomes' });
  }
});

router.patch('/bulk', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const validIds = ids.filter((id) => mongoose.isValidObjectId(id));
    const sanitized = sanitizeFinancialEntry(req.body?.updates || {}, 'income', { partial: true });
    if (sanitized.error) return res.status(400).json({ error: sanitized.error });
    if (validIds.length === 0) return res.json({ modifiedCount: 0 });

    const result = await IncomeModel.updateMany(
      { _id: { $in: validIds }, userId: req.user.userId },
      { $set: sanitized.data }
    );
    res.json({ modifiedCount: result.modifiedCount });
  } catch {
    res.status(500).json({ error: 'Failed to bulk update incomes' });
  }
});

router.delete('/bulk', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const validIds = ids.filter((id) => mongoose.isValidObjectId(id));
    if (validIds.length === 0) return res.json({ deletedCount: 0 });

    const incs = await IncomeModel.find({
      _id: { $in: validIds },
      userId: req.user.userId,
    }).lean();

    const seriesIds = new Set<string>();
    incs.forEach((inc: any) => {
      const rec = inc.recurrence;
      const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);
      seriesIds.add(isSeriesId ? rec : inc._id.toString());
    });

    const seriesObjectIds = Array.from(seriesIds).filter((id) => mongoose.isValidObjectId(id));
    const resDel = await IncomeModel.deleteMany({
      userId: req.user.userId,
      $or: [
        { _id: { $in: [...validIds, ...seriesObjectIds] } },
        { recurrence: { $in: Array.from(seriesIds) } },
      ],
    });
    res.json({ deletedCount: resDel.deletedCount });
  } catch {
    res.status(500).json({ error: 'Failed to bulk delete incomes' });
  }
});

router.post('/', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const sanitized = sanitizeFinancialEntry(req.body || {}, 'income');
    if (sanitized.error) return res.status(400).json({ error: sanitized.error });

    const newIncome = new IncomeModel({ ...sanitized.data, userId: req.user.userId });
    const savedIncome = await newIncome.save();
    res.status(201).json({
      ...savedIncome.toObject(),
      type: 'income',
      id: savedIncome._id.toString(),
    });
  } catch {
    res.status(500).json({ error: 'Failed to add income' });
  }
});

router.put('/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'ID de receita inválido' });
    }

    const sanitized = sanitizeFinancialEntry(req.body || {}, 'income', { partial: true });
    if (sanitized.error) return res.status(400).json({ error: sanitized.error });

    const updatedIncome = await IncomeModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: sanitized.data },
      { returnDocument: 'after' }
    );
    if (!updatedIncome) {
      return res.status(404).json({ error: 'Income not found or unauthorized' });
    }
    res.json({
      ...updatedIncome.toObject(),
      type: 'income',
      id: updatedIncome._id.toString(),
    });
  } catch {
    res.status(500).json({ error: 'Failed to update income' });
  }
});

router.delete('/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) {
      return res.status(503).json({ error: 'Database not connected' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'ID de receita inválido' });
    }

    const incomeToDelete = await IncomeModel.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!incomeToDelete) {
      return res.json({ message: 'Income already deleted' });
    }

    await IncomeModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });

    const rec = incomeToDelete.recurrence;
    const isSeriesId = rec && !['mensal', 'semanal', 'anual'].includes(rec);

    if (isSeriesId) {
      await IncomeModel.deleteMany({ recurrence: rec, userId: req.user.userId });
      if (mongoose.isValidObjectId(rec)) {
        await IncomeModel.findOneAndDelete({ _id: rec, userId: req.user.userId });
      }
    } else {
      await IncomeModel.deleteMany({ recurrence: req.params.id, userId: req.user.userId });
    }

    return res.json({ message: 'Income and its series deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/incomes/:id error:', error);
    return res.status(500).json({ error: 'Failed to delete income' });
  }
});

export default router;
