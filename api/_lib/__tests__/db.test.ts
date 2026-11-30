import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { connectDB } from '../db';

describe('connectDB resilience & reconnect', () => {
  const originalUri = process.env.MONGODB_URI;
  let originalReadyStateDescriptor: PropertyDescriptor | undefined;
  let mockReadyState = 0;

  beforeEach(() => {
    process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.example.mongodb.net/financas';
    mockReadyState = 0;
    (globalThis as { mongoosePromise?: unknown }).mongoosePromise = null;

    originalReadyStateDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => mockReadyState,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = originalUri;

    if (originalReadyStateDescriptor) {
      Object.defineProperty(mongoose.connection, 'readyState', originalReadyStateDescriptor);
    }
    (globalThis as { mongoosePromise?: unknown }).mongoosePromise = null;
  });

  it('reconecta imediatamente na primeira chamada após desconexão ociosa (sem retornar 503 falso)', async () => {
    const connectSpy = vi.spyOn(mongoose, 'connect').mockImplementation(async () => {
      mockReadyState = 1;
      return mongoose;
    });
    vi.spyOn(mongoose, 'disconnect').mockImplementation(async () => {
      mockReadyState = 0;
    });

    // 1ª conexão inicial
    expect(await connectDB()).toBe(true);
    expect(connectSpy).toHaveBeenCalledTimes(1);

    // Simula container congelado / Atlas encerrando socket ocioso
    mockReadyState = 0;

    // Próxima requisição DEVE reconectar já na 1ª tentativa (antes retornava false -> 503!)
    expect(await connectDB()).toBe(true);
    expect(connectSpy).toHaveBeenCalledTimes(2);
  });

  it('faz retry automático 1x quando a primeira tentativa de conexão falha transitoriamente', async () => {
    let attempts = 0;
    const connectSpy = vi.spyOn(mongoose, 'connect').mockImplementation(async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error('Server selection timed out');
      }
      mockReadyState = 1;
      return mongoose;
    });
    vi.spyOn(mongoose, 'disconnect').mockImplementation(async () => {
      mockReadyState = 0;
    });

    const ok = await connectDB();
    expect(ok).toBe(true);
    expect(connectSpy).toHaveBeenCalledTimes(2);
  });
});
