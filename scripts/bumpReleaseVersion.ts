import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

export type BumpKind = 'major' | 'minor' | 'patch' | 'none';

export interface SemverTuple {
  major: number;
  minor: number;
  patch: number;
}

const CLEAN_SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)$/;

export function parseSemver(raw: string): SemverTuple | null {
  const match = (raw || '').trim().match(CLEAN_SEMVER_RE);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

export function formatSemver(v: SemverTuple): string {
  return `${v.major}.${v.minor}.${v.patch}`;
}

export function compareSemver(a: SemverTuple, b: SemverTuple): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  return a.patch - b.patch;
}

/**
 * Determina o tipo de incremento semântico a partir de override explícito ou da mensagem do commit.
 * Por padrão, cada commit incrementa `patch` (ex.: 3.0.0 -> 3.0.1 -> 3.0.2).
 * Use `[minor]` para incrementar minor ou `[major]` / `BREAKING CHANGE` / `tipo!:` para major.
 */
export function detectBumpType(commitMessage: string, explicitOverride?: string): BumpKind {
  const cleanOverride = (explicitOverride || '').trim().toLowerCase();
  if (
    cleanOverride === 'major' ||
    cleanOverride === 'minor' ||
    cleanOverride === 'patch' ||
    cleanOverride === 'none'
  ) {
    return cleanOverride;
  }

  const msg = (commitMessage || '').trim();
  if (
    /\[major\]/i.test(msg) ||
    /BREAKING CHANGE:/i.test(msg) ||
    /^[a-z]+(?:\([^)]+\))?!:/i.test(msg)
  ) {
    return 'major';
  }
  if (/\[minor\]/i.test(msg)) {
    return 'minor';
  }
  return 'patch';
}

export function bumpSemver(base: SemverTuple, kind: BumpKind): SemverTuple {
  if (kind === 'major') {
    return { major: base.major + 1, minor: 0, patch: 0 };
  }
  if (kind === 'minor') {
    return { major: base.major, minor: base.minor + 1, patch: 0 };
  }
  if (kind === 'patch') {
    return { major: base.major, minor: base.minor, patch: base.patch + 1 };
  }
  return { ...base };
}

/**
 * Calcula a próxima versão a partir do maior valor entre `package.json` e as tags `vX.Y.Z` existentes,
 * garantindo que nunca haja colisão com releases já publicadas.
 */
export function computeNextReleaseVersion(options: {
  packageVersion: string;
  existingTags: string[];
  commitMessage?: string;
  explicitBump?: string;
}): { version: string; tag: string; bump: BumpKind; changed: boolean } {
  const pkgSemver = parseSemver(options.packageVersion) ?? { major: 1, minor: 0, patch: 0 };
  let highest = pkgSemver;

  for (const rawTag of options.existingTags) {
    const parsed = parseSemver(rawTag);
    if (parsed && compareSemver(parsed, highest) > 0) {
      highest = parsed;
    }
  }

  const bump = detectBumpType(options.commitMessage || '', options.explicitBump);
  const next = bumpSemver(highest, bump);
  const version = formatSemver(next);

  return {
    version,
    tag: `v${version}`,
    bump,
    changed: version !== formatSemver(pkgSemver) || bump !== 'none',
  };
}

export function updatePackageVersionFiles(rootDir: string, nextVersion: string): void {
  const pkgPath = path.join(rootDir, 'package.json');
  const pkgRaw = fs.readFileSync(pkgPath, 'utf8');
  const pkgLineEnding = pkgRaw.includes('\r\n') ? '\r\n' : '\n';
  const pkgJson = JSON.parse(pkgRaw) as { version?: string };
  pkgJson.version = nextVersion;
  fs.writeFileSync(
    pkgPath,
    `${JSON.stringify(pkgJson, null, 2).replace(/\n/g, pkgLineEnding)}${pkgLineEnding}`,
    'utf8'
  );

  const lockPath = path.join(rootDir, 'package-lock.json');
  if (fs.existsSync(lockPath)) {
    const lockRaw = fs.readFileSync(lockPath, 'utf8');
    const lockLineEnding = lockRaw.includes('\r\n') ? '\r\n' : '\n';
    const lockJson = JSON.parse(lockRaw) as {
      version?: string;
      packages?: Record<string, { version?: string }>;
    };
    lockJson.version = nextVersion;
    if (lockJson.packages && lockJson.packages['']) {
      lockJson.packages[''].version = nextVersion;
    }
    fs.writeFileSync(
      lockPath,
      `${JSON.stringify(lockJson, null, 2).replace(/\n/g, lockLineEnding)}${lockLineEnding}`,
      'utf8'
    );
  }
}

function listGitTags(cwd: string): string[] {
  try {
    const out = execSync('git tag -l "v*"', { cwd, encoding: 'utf8' });
    return out
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function readLatestCommitMessage(cwd: string): string {
  try {
    return execSync('git log -1 --pretty=%B', { cwd, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

function main(): void {
  const rootDir = process.cwd();
  const pkgPath = path.join(rootDir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
  const currentVersion = (pkg.version || '1.0.0').trim();
  const explicitBump = process.env.RELEASE_BUMP_TYPE || '';
  const commitMessage = process.env.RELEASE_COMMIT_MESSAGE || readLatestCommitMessage(rootDir);
  const existingTags = listGitTags(rootDir);

  const result = computeNextReleaseVersion({
    packageVersion: currentVersion,
    existingTags,
    commitMessage,
    explicitBump,
  });

  if (result.changed && result.bump !== 'none') {
    updatePackageVersionFiles(rootDir, result.version);
  }

  const githubOutput = process.env.GITHUB_OUTPUT;
  if (githubOutput) {
    fs.appendFileSync(
      githubOutput,
      `version=${result.version}\ntag=${result.tag}\nbump=${result.bump}\nchanged=${result.changed}\n`,
      'utf8'
    );
  }

  console.log(
    `🏷️ Versão calculada: ${result.tag} (bump: ${result.bump}, atual: v${currentVersion})`
  );
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  main();
}
