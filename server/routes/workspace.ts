import { Router } from 'express';
import mongoose from 'mongoose';
import { connectDB } from '../../api/_lib/db.js';
import { NoteModel, FuturePurchaseModel, SavingsGoalModel } from '../../api/_lib/models.js';
import { sanitizeSavingsGoalPayload, sanitizeNotePayload, sanitizeFuturePurchasePayload } from '../../api/_lib/validators.js';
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

    const sanitized = sanitizeNotePayload(req.body || {}, { partial: false });
    const newNote = new NoteModel({
      userId: req.user.userId,
      ...sanitized,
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

    const updateData = sanitizeNotePayload(req.body || {}, { partial: true });
    const updatedNote = await NoteModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: updateData },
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
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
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

    const { data: sanitized, error: validationErr } = sanitizeFuturePurchasePayload(req.body || {}, { partial: false });
    if (validationErr || !sanitized) {
      return res.status(400).json({ error: validationErr || 'Dados inválidos' });
    }
    const newItem = new FuturePurchaseModel({
      userId: req.user.userId,
      ...sanitized,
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

    const { data: updateData, error: validationErr } = sanitizeFuturePurchasePayload(req.body || {}, { partial: true });
    if (validationErr || !updateData) {
      return res.status(400).json({ error: validationErr || 'Dados inválidos' });
    }
    const updated = await FuturePurchaseModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: updateData },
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
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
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

    const sanitized = sanitizeSavingsGoalPayload(req.body || {}, { partial: false });
    const newGoal = new SavingsGoalModel({
      userId: req.user.userId,
      ...sanitized,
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

    const updateData = sanitizeSavingsGoalPayload(req.body || {}, { partial: true });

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
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'ID de meta inválido' });

    await SavingsGoalModel.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    res.json({ message: 'Meta de economia excluída com sucesso' });
  } catch {
    res.status(500).json({ error: 'Failed to delete savings goal' });
  }
});

export default router;
