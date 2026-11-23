import mongoose from 'mongoose';
import dotenv from 'dotenv';

let cachedPromise: Promise<typeof mongoose> | null = (global as any).mongoosePromise || null;

export function getMongoUri(): string {
  if (mongoose.connection.readyState !== 1) {
    dotenv.config({ path: '.env.local', override: true });
    dotenv.config({ override: true });
  }
  return (
    process.env.MONGODB_URI ||
    process.env.MONGODB_URL ||
    process.env.MONGODB_CONNECTION_STRING ||
    process.env._URL ||
    process.env.URL ||
    ''
  );
}

export function isDBConnected(): boolean {
  return Number(mongoose.connection.readyState) === 1;
}

export async function connectDB(): Promise<boolean> {
  if (Number(mongoose.connection.readyState) === 1) {
    return true;
  }

  if (mongoose.connection.readyState === 0 || mongoose.connection.readyState === 3) {
    cachedPromise = null;
    (global as any).mongoosePromise = null;
  }

  const uri = getMongoUri();
  if (!uri || (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://'))) {
    console.warn('MongoDB connection string was not found or is invalid.');
    return false;
  }

  if (!cachedPromise) {
    const opts: mongoose.ConnectOptions = {
      maxPoolSize: 20,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4,
      compressors: ['zlib'],
    };

    cachedPromise = mongoose
      .connect(uri, opts)
      .then((m) => {
        console.log('✅ Connected to MongoDB');
        return m;
      })
      .catch((err) => {
        cachedPromise = null;
        (global as any).mongoosePromise = null;
        console.error('❌ Failed to connect to MongoDB:', err?.message || err);
        return null as any;
      });

    (global as any).mongoosePromise = cachedPromise;
  }

  try {
    const conn = await cachedPromise;
    return Boolean(conn && Number(mongoose.connection.readyState) === 1);
  } catch {
    cachedPromise = null;
    (global as any).mongoosePromise = null;
    return false;
  }
}

export function parseRequestBody(body: unknown): Record<string, unknown> {
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (body && typeof body === 'object') {
    return body as Record<string, unknown>;
  }
  return {};
}
