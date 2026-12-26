import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  bumpSemver,
  compareSemver,
  computeNextReleaseVersion,
  detectBumpType,
  parseSemver,
  updatePackageVersionFiles,
} from '../../../scripts/bumpReleaseVersion';

describe('bumpReleaseVersion (Auto Release SemVer)', () => {
  it('faz parse apenas de versões SemVer limpas e ignora tags com sufixo legado', () => {
    expect(parseSemver('3.0.0')).toEqual({ major: 3, minor: 0, patch: 0 });
    expect(parseSemver('v3.2.15')).toEqual({ major: 3, minor: 2, patch: 15 });
    expect(parseSemver('v3.0.0-b44')).toBeNull();
    expect(parseSemver('invalid')).toBeNull();
  });

  it('compara versões corretamente', () => {
    expect(compareSemver({ major: 3, minor: 0, patch: 1 }, { major: 3, minor: 0, patch: 0 })).toBeGreaterThan(0);
    expect(compareSemver({ major: 3, minor: 1, patch: 0 }, { major: 3, minor: 0, patch: 99 })).toBeGreaterThan(0);
    expect(compareSemver({ major: 4, minor: 0, patch: 0 }, { major: 3, minor: 9, patch: 9 })).toBeGreaterThan(0);
  });

  it('detecta o tipo de bump a partir do override ou da mensagem do commit', () => {
    expect(detectBumpType('feat: nova funcionalidade')).toBe('patch');
    expect(detectBumpType('fix: ajuste no teclado')).toBe('patch');
    expect(detectBumpType('feat: tutorial guiado [minor]')).toBe('minor');
    expect(detectBumpType('feat!: nova arquitetura')).toBe('major');
    expect(detectBumpType('refactor: muda api\n\nBREAKING CHANGE: remove endpoint')).toBe('major');
    expect(detectBumpType('feat: ajuste [major]')).toBe('major');
    expect(detectBumpType('fix: algo', 'minor')).toBe('minor');
    expect(detectBumpType('feat!: algo', 'none')).toBe('none');
  });

  it('incrementa patch, minor e major corretamente', () => {
    expect(bumpSemver({ major: 3, minor: 0, patch: 0 }, 'patch')).toEqual({ major: 3, minor: 0, patch: 1 });
    expect(bumpSemver({ major: 3, minor: 0, patch: 9 }, 'minor')).toEqual({ major: 3, minor: 1, patch: 0 });
    expect(bumpSemver({ major: 3, minor: 4, patch: 2 }, 'major')).toEqual({ major: 4, minor: 0, patch: 0 });
    expect(bumpSemver({ major: 3, minor: 4, patch: 2 }, 'none')).toEqual({ major: 3, minor: 4, patch: 2 });
  });

  it('usa o maior valor entre package.json e tags existentes para evitar colisão de release', () => {
    const next = computeNextReleaseVersion({
      packageVersion: '3.0.0',
      existingTags: ['v3.0.0', 'v3.0.0-b44', 'v3.0.4'],
      commitMessage: 'fix: corrige pasta',
    });
    expect(next).toEqual({
      version: '3.0.5',
      tag: 'v3.0.5',
      bump: 'patch',
      changed: true,
    });

    const minorNext = computeNextReleaseVersion({
      packageVersion: '3.0.5',
      existingTags: ['v3.0.5'],
      commitMessage: 'feat: tutorial guiado [minor]',
    });
    expect(minorNext).toEqual({
      version: '3.1.0',
      tag: 'v3.1.0',
      bump: 'minor',
      changed: true,
    });
  });

  it('atualiza package.json e package-lock.json preservando a estrutura', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'financas-bump-'));
    try {
      fs.writeFileSync(
        path.join(tmpDir, 'package.json'),
        JSON.stringify({ name: 'finance-os', version: '3.0.0' }, null, 2) + '\n',
        'utf8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'package-lock.json'),
        JSON.stringify(
          {
            name: 'finance-os',
            version: '3.0.0',
            packages: { '': { name: 'finance-os', version: '3.0.0' } },
          },
          null,
          2
        ) + '\n',
        'utf8'
      );

      updatePackageVersionFiles(tmpDir, '3.0.1');

      const pkg = JSON.parse(fs.readFileSync(path.join(tmpDir, 'package.json'), 'utf8'));
      const lock = JSON.parse(fs.readFileSync(path.join(tmpDir, 'package-lock.json'), 'utf8'));
      expect(pkg.version).toBe('3.0.1');
      expect(lock.version).toBe('3.0.1');
      expect(lock.packages[''].version).toBe('3.0.1');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
