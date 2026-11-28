import jwt from 'jsonwebtoken';
import { getJwtSecret, isOwnerEmail } from '../../api/_lib/auth.js';

export const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.status(401).json({ error: 'No token provided' });

  try {
    const user = jwt.verify(token, getJwtSecret()) as Record<string, unknown>;
    if (!isOwnerEmail(user?.email)) {
      return res.status(403).json({ error: 'Acesso restrito ao proprietário da conta.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};
