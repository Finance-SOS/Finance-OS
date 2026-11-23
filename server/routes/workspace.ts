import { Router } from 'express';
import mongoose from 'mongoose';
import { connectDB } from '../../api/_lib/db.js';
import { NoteModel, FuturePurchaseModel, SavingsGoalModel } from '../../api/_lib/models.js';
import { sanitizeSavingsBlocks } from '../../api/_lib/validators.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();
router.use(authenticateToken);

// --- Notes ---
router.get('/notes', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const notes = await NoteModel.find({ userId: req.user.userId }).sort({ pinned: -1, updatedAt: -1 }).lean();
    res.json(notes.map((n: any) => ({ ...n, id: n.id || n._id?.toString() })));
  } catch {
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

router.post('/notes', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const { title, content, color, pinned, category } = req.body;
    const newNote = new NoteModel({
      userId: req.user.userId,
      title: title || '',
      content: content || '',
      color: color || 'amber',
      pinned: Boolean(pinned),
      category: category || 'Geral',
    });
    const savedNote = await newNote.save();
    res.status(201).json({ ...savedNote.toObject(), id: savedNote._id.toString() });
  } catch {
    res.status(500).json({ error: 'Failed to create note' });
  }
});

router.put('/notes/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'ID de nota inválido' });

    const { _id, userId, ...updateData } = req.body;
    const updatedNote = await NoteModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updateData,
      { returnDocument: 'after' }
    );
    if (!updatedNote) return res.status(404).json({ error: 'Nota não encontrada' });
    res.json({ ...updatedNote.toObject(), id: updatedNote._id.toString() });
  } catch {
    res.status(500).json({ error: 'Failed to update note' });
  }
});

router.delete('/notes/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.json({ message: 'Nota deletada (local)' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'ID de nota inválido' });

    await NoteModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    res.json({ message: 'Nota excluída com sucesso' });
  } catch {
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

// --- Future Purchases ---
router.get('/future-purchases', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const items = await FuturePurchaseModel.find({ userId: req.user.userId })
      .sort({ targetDate: 1, createdAt: -1 })
      .lean();
    res.json(items.map((item: any) => ({ ...item, id: item.id || item._id?.toString() })));
  } catch {
    res.status(500).json({ error: 'Failed to fetch future purchases' });
  }
});

router.post('/future-purchases', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const { title, amount, installments, targetDate, category, account, priority, status, includeInSimulation, notes, link } = req.body;
    const newItem = new FuturePurchaseModel({
      userId: req.user.userId,
      title: String(title || 'Compra Planejada').trim(),
      amount: Number(amount) || 0,
      installments: Math.max(1, Number(installments) || 1),
      targetDate: targetDate || new Date().toISOString().split('T')[0],
      category: category || 'outros',
      account: account || 'cartao_credito',
      priority: priority || 'medium',
      status: status || 'planned',
      includeInSimulation: includeInSimulation !== undefined ? Boolean(includeInSimulation) : true,
      notes: notes || '',
      link: link || '',
    });
    const saved = await newItem.save();
    res.status(201).json({ ...saved.toObject(), id: saved._id.toString() });
  } catch {
    res.status(500).json({ error: 'Failed to create future purchase' });
  }
});

router.put('/future-purchases/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'ID inválido' });

    const { _id, userId, ...updateData } = req.body;
    const updated = await FuturePurchaseModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updateData,
      { returnDocument: 'after' }
    );
    if (!updated) return res.status(404).json({ error: 'Item não encontrado' });
    res.json({ ...updated.toObject(), id: updated._id.toString() });
  } catch {
    res.status(500).json({ error: 'Failed to update future purchase' });
  }
});

router.delete('/future-purchases/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.json({ message: 'Item deletado (local)' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'ID inválido' });

    await FuturePurchaseModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    res.json({ message: 'Compra planejada excluída com sucesso' });
  } catch {
    res.status(500).json({ error: 'Failed to delete future purchase' });
  }
});

// --- Savings Goals ---
router.get('/savings-goals', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const goals = await SavingsGoalModel.find({ userId: req.user.userId }).sort({ createdAt: -1 }).lean();
    res.json(goals.map((g: any) => ({ ...g, id: g.id || g._id?.toString() })));
  } catch {
    res.status(500).json({ error: 'Failed to fetch savings goals' });
  }
});

router.post('/savings-goals', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const { title, description, templateId, color, icon, targetAmount, blocks } = req.body;
    const cleanBlocks = sanitizeSavingsBlocks(blocks);
    const computedTarget = cleanBlocks.reduce((sum, b) => sum + b.amount, 0);

    const newGoal = new SavingsGoalModel({
      userId: req.user.userId,
      title: String(title || 'Meta de Economia').trim(),
      description: String(description || '').trim(),
      templateId: String(templateId || 'custom'),
      color: String(color || '#10b981'),
      icon: String(icon || 'PiggyBank'),
      targetAmount: Number(targetAmount) || Number(computedTarget.toFixed(2)),
      blocks: cleanBlocks,
    });
    const saved = await newGoal.save();
    res.status(201).json({ ...saved.toObject(), id: saved._id.toString() });
  } catch {
    res.status(500).json({ error: 'Failed to create savings goal' });
  }
});

router.put('/savings-goals/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'ID de meta inválido' });

    const { title, description, templateId, color, icon, targetAmount, blocks } = req.body;
    const updateData: Record<string, unknown> = {};

    if (title !== undefined) updateData.title = String(title).trim();
    if (description !== undefined) updateData.description = String(description).trim();
    if (templateId !== undefined) updateData.templateId = String(templateId);
    if (color !== undefined) updateData.color = String(color);
    if (icon !== undefined) updateData.icon = String(icon);
    if (blocks !== undefined) {
      const cleanBlocks = sanitizeSavingsBlocks(blocks);
      updateData.blocks = cleanBlocks;
      updateData.targetAmount = Number(
        (targetAmount !== undefined
          ? Number(targetAmount)
          : cleanBlocks.reduce((sum, b) => sum + b.amount, 0)
        ).toFixed(2)
      );
    } else if (targetAmount !== undefined) {
      updateData.targetAmount = Number(targetAmount) || 0;
    }

    const updated = await SavingsGoalModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: updateData },
      { returnDocument: 'after' }
    );
    if (!updated) return res.status(404).json({ error: 'Meta de economia não encontrada' });
    res.json({ ...updated.toObject(), id: updated._id.toString() });
  } catch {
    res.status(500).json({ error: 'Failed to update savings goal' });
  }
});

router.delete('/savings-goals/:id', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.json({ message: 'Meta excluída (local)' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'ID de meta inválido' });

    await SavingsGoalModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    res.json({ message: 'Meta de economia excluída com sucesso' });
  } catch {
    res.status(500).json({ error: 'Failed to delete savings goal' });
  }
});

export default router;
