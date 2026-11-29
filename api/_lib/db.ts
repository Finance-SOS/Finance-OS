import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Carrega .env primeiro e permite que .env.local sobrescreva localmente (precedência padrão)
let envLoaded = false;
function loadEnvOnce() {
  if (envLoaded) return;
  envLoaded = true;
  if (process.env.VERCEL !== '1') {
    dotenv.config();
    dotenv.config({ path: '.env.local', override: true });
  }
}

const globalWithMongoose = globalThis as typeof globalThis & {
  mongoosePromise?: Promise<typeof mongoose | null> | null;
};

let cachedPromise: Promise<typeof mongoose | null> | null =
  globalWithMongoose.mongoosePromise || null;

export function getMongoUri(): string {
  loadEnvOnce();
  return (
    process.env.MONGODB_URI ||
    process.env.MONGODB_URL ||
    process.env.MONGODB_CONNECTION_STRING ||
    ''
  ).trim();
}

export async function connectDB(): Promise<boolean> {
  if (Number(mongoose.connection.readyState) === 1) {
    return true;
  }

  const uri = getMongoUri();
  if (!uri || (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://'))) {
    console.warn('MongoDB connection string was not found or is invalid.');
    return false;
  }

  // Só recria a promessa se não houver nenhuma conexão em andamento
  if (!cachedPromise) {
    const isServerless = process.env.VERCEL === '1';
    const opts: mongoose.ConnectOptions = {
      maxPoolSize: isServerless ? 5 : 20,
      minPoolSize: isServerless ? 0 : 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4,
      compressors: ['zlib'],
    };

    const connectAttempt = mongoose
      .connect(uri, opts)
      .then((m) => {
        console.log('✅ Connected to MongoDB');
        return m;
      })
      .catch((err) => {
        if (cachedPromise === connectAttempt) {
          cachedPromise = null;
          globalWithMongoose.mongoosePromise = null;
        }
        console.error('❌ Failed to connect to MongoDB:', err?.message || err);
        return null;
      });

    cachedPromise = connectAttempt;
    globalWithMongoose.mongoosePromise = connectAttempt;
  }

  try {
    const conn = await cachedPromise;
    const isConnected = Boolean(conn && Number(mongoose.connection.readyState) === 1);
    if (!isConnected) {
      cachedPromise = null;
      globalWithMongoose.mongoosePromise = null;
    }
    return isConnected;
  } catch {
    cachedPromise = null;
    globalWithMongoose.mongoosePromise = null;
    return false;
  }
}

const MAX_SANITIZE_DEPTH = 12;

export function stripMongoOperators(value: unknown, depth = 0): unknown {
  if (depth > MAX_SANITIZE_DEPTH) {
    return undefined;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripMongoOperators(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (
        key.startsWith('$') ||
        key.includes('.') ||
        key === '__proto__' ||
        key === 'constructor' ||
        key === 'prototype'
      ) {
        continue;
      }
      const sanitizedVal = stripMongoOperators(val, depth + 1);
      if (sanitizedVal !== undefined) {
        clean[key] = sanitizedVal;
      }
    }
    return clean;
  }
  return value;
}

export function parseRequestBody(body: unknown): Record<string, unknown> {
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      if (Array.isArray(parsed)) {
        return stripMongoOperators(parsed) as unknown as Record<string, unknown>;
      }
      return parsed && typeof parsed === 'object'
        ? (stripMongoOperators(parsed) as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  if (body && typeof body === 'object') {
    return stripMongoOperators(body) as Record<string, unknown>;
  }
  return {};
}
