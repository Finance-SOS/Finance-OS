import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from '../_lib/transactions.js';
import { UserModel } from '../_lib/auth.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

type VercelLikeResponse = {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
};

const JWT_SECRET = process.env.JWT_SECRET || "fallback_default_secret_key_change_me";

export default async function handler(req: IncomingMessage & { method?: string; body?: unknown }, res: ServerResponse & {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
} & VercelLikeResponse) {
  try {
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      res.setHeader('Allow', 'POST,OPTIONS');
      return res.status(204).json(null);
    }

    if (method === 'POST') {
      const connected = await connectDB();
      if (!connected) {
        return res.status(503).json({ error: 'Database not connected' });
      }

      const payload = parseRequestBody(req.body);
      const { email, password, rememberMe } = payload as any;

      if (!email || !password) return res.status(400).json({ error: "Email and password are required" });

      const user = await UserModel.findOne({ email });
      if (!user) return res.status(401).json({ error: "Invalid email or password" });

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(401).json({ error: "Invalid email or password" });

      const expiresIn = rememberMe === false ? '12h' : '30d';
      const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn });
      return res.status(200).json({ token, user: user.toJSON() });
    }

    res.setHeader('Allow', 'POST,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });

  } catch (error: any) {
    console.error(`[auth/login] Fatal Error:`, error);
    return res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Erro desconhecido no servidor' 
    });
  }
}