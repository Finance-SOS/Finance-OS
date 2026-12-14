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

function getInFlightPromise(): Promise<typeof mongoose | null> | null {
  return globalWithMongoose.mongoosePromise || null;
}

function setInFlightPromise(p: Promise<typeof mongoose | null> | null): void {
  globalWithMongoose.mongoosePromise = p;
}

export function getMongoUri(): string {
  loadEnvOnce();
  return (
    process.env.MONGODB_URI ||
    process.env.MONGODB_URL ||
    process.env.MONGODB_CONNECTION_STRING ||
    ''
  ).trim();
}

function buildConnectOptions(): mongoose.ConnectOptions {
  const isServerless = process.env.VERCEL === '1';
  const isProd = process.env.NODE_ENV === 'production';
  return {
    maxPoolSize: isServerless ? 5 : 20,
    minPoolSize: isServerless ? 0 : 2,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxIdleTimeMS: isServerless ? 25000 : 60000,
    family: 4,
    compressors: ['zlib'],
    autoIndex: !isProd,
  };
}

async function attemptSingleConnect(uri: string): Promise<typeof mongoose | null> {
  // Se o socket ficou travado em estado intermediário de desconexão, limpa antes de reconectar
  if (Number(mongoose.connection.readyState) === 3) {
    await mongoose.disconnect().catch(() => {});
  }

  try {
    const m = await mongoose.connect(uri, buildConnectOptions());
    if (Number(mongoose.connection.readyState) === 1) {
      console.log('✅ Connected to MongoDB');
      return m;
    }
    return null;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('❌ Failed to connect to MongoDB:', msg);
    return null;
  }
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

  let inFlight = getInFlightPromise();

  // Só reutiliza promessa se houver uma conexão realmente em andamento (nunca promessa resolvida antiga)
  if (!inFlight) {
    const connectAttempt = (async (): Promise<typeof mongoose | null> => {
      const first = await attemptSingleConnect(uri);
      if (first && Number(mongoose.connection.readyState) === 1) {
        return first;
      }

      // Retry automático 1x após falha transitória (ex: container recém-acordado / socket ocioso reciclado pelo Atlas)
      await mongoose.disconnect().catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 350));
      return attemptSingleConnect(uri);
    })().finally(() => {
      // Limpa sempre ao finalizar para que desconexões futuras reconectem já na 1ª tentativa
      if (getInFlightPromise() === connectAttempt) {
        setInFlightPromise(null);
      }
    });

    inFlight = connectAttempt;
    setInFlightPromise(connectAttempt);
  }

  try {
    const conn = await inFlight;
    return Boolean(conn && Number(mongoose.connection.readyState) === 1);
  } catch {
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
