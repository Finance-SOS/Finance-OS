import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT_DIR = process.cwd();
const DEFAULT_KEYSTORE_PATH = path.join(ROOT_DIR, 'android-release.jks');
const DEFAULT_SECRETS_PATH = path.join(ROOT_DIR, 'backups', 'android-signing-secrets.txt');
const DEFAULT_ASSETLINKS_PATH = path.join(ROOT_DIR, 'public', '.well-known', 'assetlinks.json');
const DEFAULT_APP_ID = (process.env.ANDROID_APP_ID || 'app.planilhafinancas.mobile').trim();
const DEFAULT_KEY_ALIAS = (process.env.ANDROID_KEY_ALIAS || 'financas-release').trim();
const DEFAULT_DNAME = 'CN=Financas, OU=Mobile, O=Finance OS, L=Sao Paulo, ST=SP, C=BR';

export interface AssetLinksStatement {
  relation: string[];
  target: {
    namespace: 'android_app';
    package_name: string;
    sha256_cert_fingerprints: string[];
  };
}

/**
 * Normaliza um fingerprint SHA-256 para o formato padrão do Android Digital Asset Links
 * (32 bytes em hex maiúsculo separados por dois pontos: `AA:BB:CC:...`).
 */
export function normalizeSha256Fingerprint(raw: string): string {
  const match = raw.match(/(?:SHA-?256\s*:\s*)?((?:[0-9A-Fa-f]{2}:){31}[0-9A-Fa-f]{2})/i);
  if (match?.[1]) {
    return match[1].toUpperCase();
  }
  const hexOnly = raw.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
  if (hexOnly.length === 64) {
    return hexOnly.match(/.{2}/g)!.join(':');
  }
  throw new Error('Não foi possível extrair um fingerprint SHA-256 válido do certificado Android.');
}

/**
 * Monta o conteúdo de `public/.well-known/assetlinks.json` para vincular o APK
 * ao domínio web (Deep Links + compartilhamento de senhas com Google Password Manager).
 */
export function buildAssetLinksJson(
  packageName: string,
  sha256Fingerprint: string,
  existingStatements: AssetLinksStatement[] = []
): AssetLinksStatement[] {
  const normalizedPkg = packageName.trim();
  const normalizedFp = normalizeSha256Fingerprint(sha256Fingerprint);
  const requiredRelations = [
    'delegate_permission/common.handle_all_urls',
    'delegate_permission/common.get_login_creds',
  ];

  const cloned: AssetLinksStatement[] = existingStatements
    .filter((entry) => entry && entry.target && entry.target.namespace === 'android_app')
    .map((entry) => ({
      relation: Array.from(new Set(entry.relation || [])),
      target: {
        namespace: 'android_app' as const,
        package_name: entry.target.package_name,
        sha256_cert_fingerprints: Array.from(
          new Set((entry.target.sha256_cert_fingerprints || []).map((fp) => fp.toUpperCase()))
        ),
      },
    }));

  const existing = cloned.find((entry) => entry.target.package_name === normalizedPkg);
  if (existing) {
    for (const rel of requiredRelations) {
      if (!existing.relation.includes(rel)) {
        existing.relation.push(rel);
      }
    }
    if (!existing.target.sha256_cert_fingerprints.includes(normalizedFp)) {
      existing.target.sha256_cert_fingerprints.push(normalizedFp);
    }
    return cloned;
  }

  cloned.push({
    relation: requiredRelations,
    target: {
      namespace: 'android_app',
      package_name: normalizedPkg,
      sha256_cert_fingerprints: [normalizedFp],
    },
  });

  return cloned;
}

function findKeytoolExecutable(): string {
  const exeName = process.platform === 'win32' ? 'keytool.exe' : 'keytool';

  if (process.env.JAVA_HOME) {
    const candidate = path.join(process.env.JAVA_HOME, 'bin', exeName);
    if (fs.existsSync(candidate)) return candidate;
  }

  try {
    execFileSync(exeName, ['-help'], { stdio: 'ignore' });
    return exeName;
  } catch {
    // tenta localizar em diretórios padrão de JDK no Windows
  }

  if (process.platform === 'win32') {
    const roots = [
      'C:\\Program Files\\Eclipse Adoptium',
      'C:\\Program Files\\Java',
      'C:\\Program Files\\Microsoft',
      'C:\\Program Files\\Android\\Android Studio\\jbr',
    ];
    for (const base of roots) {
      if (!fs.existsSync(base)) continue;
      const direct = path.join(base, 'bin', exeName);
      if (fs.existsSync(direct)) return direct;
      for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const nested = path.join(base, entry.name, 'bin', exeName);
        if (fs.existsSync(nested)) return nested;
      }
    }
  }

  throw new Error(
    'Utilitário "keytool" (JDK 17+) não encontrado. Instale o JDK ou defina JAVA_HOME e tente novamente.'
  );
}

function readExistingAssetLinks(filePath: string): AssetLinksStatement[] {
  if (!fs.existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? (parsed as AssetLinksStatement[]) : [];
  } catch {
    return [];
  }
}

function main(): void {
  const force = process.argv.includes('--force');
  const keystorePath = path.resolve(process.env.ANDROID_KEYSTORE_PATH || DEFAULT_KEYSTORE_PATH);
  const secretsPath = path.resolve(DEFAULT_SECRETS_PATH);
  const assetLinksPath = path.resolve(DEFAULT_ASSETLINKS_PATH);

  if (fs.existsSync(keystorePath) && !force) {
    console.log(`ℹ️ Keystore já existe em ${keystorePath}.`);
    console.log(
      '   Por segurança, o arquivo não foi sobrescrito (trocar a chave quebra atualizações do app já instalado).'
    );
    console.log('   Se realmente quiser gerar uma nova chave, execute com --force.');
    return;
  }

  const keytool = findKeytoolExecutable();

  if (fs.existsSync(keystorePath) && force) {
    fs.unlinkSync(keystorePath);
  }

  // PKCS12 exige a mesma senha para storepass e keypass; 24 bytes base64url = 32 chars criptograficamente fortes
  const password = crypto.randomBytes(24).toString('base64url');

  console.log(`🔐 Gerando keystore Android permanente (PKCS12 / RSA 2048 / 10.000 dias)...`);
  execFileSync(
    keytool,
    [
      '-genkeypair',
      '-v',
      '-keystore',
      keystorePath,
      '-storetype',
      'PKCS12',
      '-alias',
      DEFAULT_KEY_ALIAS,
      '-keyalg',
      'RSA',
      '-keysize',
      '2048',
      '-validity',
      '10000',
      '-storepass',
      password,
      '-keypass',
      password,
      '-dname',
      DEFAULT_DNAME,
    ],
    { stdio: 'pipe' }
  );

  const listOutput = execFileSync(
    keytool,
    [
      '-list',
      '-v',
      '-keystore',
      keystorePath,
      '-storepass',
      password,
      '-alias',
      DEFAULT_KEY_ALIAS,
    ],
    { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } }
  );

  const sha256 = normalizeSha256Fingerprint(listOutput);
  const keystoreBase64 = fs.readFileSync(keystorePath).toString('base64');

  // Atualiza public/.well-known/assetlinks.json com o fingerprint da chave permanente
  fs.mkdirSync(path.dirname(assetLinksPath), { recursive: true });
  const existingLinks = readExistingAssetLinks(assetLinksPath);
  const updatedLinks = buildAssetLinksJson(DEFAULT_APP_ID, sha256, existingLinks);
  fs.writeFileSync(assetLinksPath, `${JSON.stringify(updatedLinks, null, 2)}\n`, 'utf8');

  // Salva os 4 secrets prontos em backups/ (ignorado pelo .gitignore)
  fs.mkdirSync(path.dirname(secretsPath), { recursive: true });
  const secretsDoc = [
    '# ============================================================================',
    '# Finance OS — Android Release Signing Secrets (NAO COMMITAR NO GIT!)',
    '# ============================================================================',
    '# Cadastre os 4 segredos abaixo no GitHub:',
    '#   Repositorio -> Settings -> Secrets and variables -> Actions -> New repository secret',
    '#',
    '# IMPORTANTE: Guarde uma copia segura do arquivo "android-release.jks" e deste',
    '# arquivo em um cofre de senhas (ex.: Bitwarden, 1Password, Google Drive privado).',
    '# Enquanto essa mesma chave for usada, toda nova versao do APK atualiza por cima',
    '# da anterior sem precisar desinstalar o app nem perder dados.',
    '# ============================================================================',
    '',
    `APP_ID=${DEFAULT_APP_ID}`,
    `SHA256_FINGERPRINT=${sha256}`,
    '',
    '1) Secret Name: ANDROID_KEY_ALIAS',
    DEFAULT_KEY_ALIAS,
    '',
    '2) Secret Name: ANDROID_KEYSTORE_PASSWORD',
    password,
    '',
    '3) Secret Name: ANDROID_KEY_PASSWORD',
    password,
    '',
    '4) Secret Name: ANDROID_KEYSTORE_BASE64',
    keystoreBase64,
    '',
  ].join('\n');

  fs.writeFileSync(secretsPath, secretsDoc, { encoding: 'utf8', mode: 0o600 });

  // Também gera um arquivo contendo APENAS o Base64 puro (Ctrl+A -> Ctrl+C sem risco de cortar ou copiar cabeçalho)
  const rawBase64Path = path.join(path.dirname(secretsPath), 'ANDROID_KEYSTORE_BASE64.txt');
  fs.writeFileSync(rawBase64Path, keystoreBase64, { encoding: 'utf8', mode: 0o600 });

  console.log('');
  console.log('✅ Keystore permanente gerada com sucesso!');
  console.log(`   📁 Keystore (gitignored): ${path.relative(ROOT_DIR, keystorePath)}`);
  console.log(`   🔑 Alias: ${DEFAULT_KEY_ALIAS}`);
  console.log(`   🛡️ SHA-256: ${sha256}`);
  console.log(`   🌐 Digital Asset Links atualizado: ${path.relative(ROOT_DIR, assetLinksPath)}`);
  console.log(`   📄 Secrets prontos para o GitHub (gitignored): ${path.relative(ROOT_DIR, secretsPath)}`);
  console.log(`   📋 Base64 puro (Ctrl+A -> Ctrl+C, gitignored): ${path.relative(ROOT_DIR, rawBase64Path)}`);
  console.log('');
  console.log('📌 Próximo passo: copie os 4 secrets de backups/android-signing-secrets.txt para');
  console.log('   GitHub → Settings → Secrets and variables → Actions.');
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  main();
}
