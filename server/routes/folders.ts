import { Router, type Response } from 'express';
import { connectDB } from '../../api/_lib/db.js';
import {
  createFolderService,
  deleteFolderService,
  listFoldersService,
  renameFolderService,
} from '../../api/_lib/services.js';
import { authenticateToken, type AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();
router.use(authenticateToken);

router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const result = await listFoldersService(req.user.userId);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[GET /api/folders]', error);
    res.status(500).json({ error: 'Failed to fetch folders' });
  }
});

router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await createFolderService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[POST /api/folders]', error);
    res.status(500).json({ error: 'Failed to create folder' });
  }
});

router.put('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const result = await renameFolderService(req.user.userId, body);
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[PUT /api/folders]', error);
    res.status(500).json({ error: 'Failed to rename folder' });
  }
});

router.delete('/:name', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const connected = await connectDB();
    if (!connected) return res.status(503).json({ error: 'Database not connected' });
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    // Express já decodifica req.params.name; evita duplo decodeURIComponent que quebra nomes com '%'
    const result = await deleteFolderService(req.user.userId, String(req.params.name || ''));
    res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[DELETE /api/folders/:name]', error);
    res.status(500).json({ error: 'Failed to delete folder' });
  }
});

export default router;
