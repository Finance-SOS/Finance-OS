import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import type { IncomingMessage, ServerResponse } from 'http';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, trim: true },
  avatar: { type: String },
  phone: { type: String, trim: true },
  bio: { type: String, trim: true },
  occupation: { type: String, trim: true },
  resetCode: { type: String },
  resetCodeExpires: { type: Date },
}, { timestamps: true });

userSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.password;
    delete ret.resetCode;
    delete ret.resetCodeExpires;
  }
});

export const UserModel = (mongoose.models.User) || mongoose.model<any>('User', userSchema);

const JWT_SECRET = process.env.JWT_SECRET || "fallback_default_secret_key_change_me";

export function authenticateToken(req: IncomingMessage): any | null {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return null;

  try {
    const user = jwt.verify(token, JWT_SECRET);
    return user;
  } catch (err) {
    return null;
  }
}
