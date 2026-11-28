import { Router } from 'express';
import { connectDB } from '../../api/_lib/db.js';
import { FolderModel, TransactionModel, IncomeModel } from '../../api/_lib/models.js';
import { sanitizeFolderName } from '../../api/_lib/validators.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();
router.use(authenticateToken);

router.get('/', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const userId = req.user.userId;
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

    res.json(Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name)));
  } catch {
    res.status(500).json({ error: 'Failed to fetch folders' });
  }
});

router.post('/', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const name = sanitizeFolderName(req.body?.name);
    if (!name) return res.status(400).json({ error: 'Nome da pasta inválido' });

    const color = typeof req.body?.color === 'string' && req.body.color.trim() ? req.body.color.trim() : '#6366f1';
    const folder = await FolderModel.findOneAndUpdate(
      { userId: req.user.userId, name },
      { $set: { userId: req.user.userId, name, color } },
      { upsert: true, returnDocument: 'after' }
    );
    res.status(201).json(folder);
  } catch {
    res.status(500).json({ error: 'Failed to create folder' });
  }
});

router.put('/', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const oldName = sanitizeFolderName(req.body?.oldName);
    const newName = sanitizeFolderName(req.body?.newName);
    if (!oldName || !newName) {
      return res.status(400).json({ error: 'Informe o nome atual e o novo nome da pasta' });
    }

    const color = typeof req.body?.color === 'string' && req.body.color.trim() ? req.body.color.trim() : undefined;
    const userId = req.user.userId;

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

    res.json({ oldName, newName, message: 'Pasta renomeada com sucesso' });
  } catch {
    res.status(500).json({ error: 'Failed to rename folder' });
  }
});

router.delete('/:name', async (req: any, res: any) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });

    const name = sanitizeFolderName(decodeURIComponent(req.params.name || ''));
    if (!name) return res.status(400).json({ error: 'Nome da pasta obrigatório' });

    const userId = req.user.userId;
    await Promise.all([
      FolderModel.deleteMany({ userId, name }),
      TransactionModel.updateMany({ userId, group: name }, { $set: { group: '' } }),
      IncomeModel.updateMany({ userId, group: name }, { $set: { group: '' } }),
    ]);

    res.json({ message: 'Pasta excluída e desvinculada com sucesso' });
  } catch {
    res.status(500).json({ error: 'Failed to delete folder' });
  }
});

export default router;
