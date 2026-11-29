import { describe, it, expect } from 'vitest';
import { isChunkLoadError } from '../chunkRecovery';

describe('chunkRecovery', () => {
  it('identifica erros de chunk/módulo dinâmico desatualizado entre navegadores', () => {
    expect(
      isChunkLoadError(
        new TypeError('Failed to fetch dynamically imported module: https://app.test/assets/Settings-abc.js')
      )
    ).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('Unable to preload CSS for /assets/index-abc.css'))).toBe(true);
    expect(isChunkLoadError(new Error('ChunkLoadError: Loading chunk 12 failed'))).toBe(true);
  });

  it('não classifica erros comuns de runtime como erro de chunk', () => {
    expect(isChunkLoadError(new TypeError('Cannot read properties of undefined'))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
    expect(isChunkLoadError('')).toBe(false);
  });
});
