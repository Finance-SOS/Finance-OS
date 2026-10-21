import type { IncomingMessage, ServerResponse } from 'http';
import { connectDB, parseRequestBody } from '../_lib/transactions.js';
import { UserModel } from '../_lib/auth.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { seedInitialUserData } from '../_lib/initialUserData.js';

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
      const { email, password } = payload as any;

      if (!email || !password) return res.status(400).json({ error: "Email and password are required" });

      const existingUser = await UserModel.findOne({ email });
      if (existingUser) return res.status(400).json({ error: "Email already exists" });

      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = new UserModel({ email, password: hashedPassword });
      await newUser.save();

      // Inicializa dados e configurações padrão atrelados ao novo usuário
      await seedInitialUserData(newUser._id.toString());

      const token = jwt.sign({ userId: newUser._id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(201).json({ token, user: newUser.toJSON() });
    }

    res.setHeader('Allow', 'POST,OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });

  } catch (error: any) {
    console.error(`[auth/register] Fatal Error:`, error);
    return res.status(500).json({ 
      error: 'Internal Server Error', 
      details: error.message || 'Erro desconhecido no servidor' 
    });
  }
}