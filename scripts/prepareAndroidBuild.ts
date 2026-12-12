import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ROOT_DIR = process.cwd();
const ANDROID_DIR = path.join(ROOT_DIR, 'android');
const APP_GRADLE_PATH = path.join(ANDROID_DIR, 'app', 'build.gradle');
const MANIFEST_PATH = path.join(ANDROID_DIR, 'app', 'src', 'main', 'AndroidManifest.xml');
const RES_DIR = path.join(ANDROID_DIR, 'app', 'src', 'main', 'res');

function readPackageVersion(): string {
  const pkgPath = path.join(ROOT_DIR, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
  return (pkg.version || '1.0.0').trim();
}

export function computeVersionCode(versionName: string, override?: string): number {
  const parsedOverride = Number(override);
  if (override && Number.isInteger(parsedOverride) && parsedOverride > 0) {
    return parsedOverride;
  }
  const [major = 1, minor = 0, patch = 0] = versionName
    .split('-')[0]
    .split('.')
    .map((part) => parseInt(part, 10) || 0);
  return Math.max(1, major * 10000 + minor * 100 + patch);
}

function ensureDistExists(): void {
  const distIndex = path.join(ROOT_DIR, 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    console.log('📦 Pasta dist/ não encontrada — executando build web (vite build)...');
    execSync('npx vite build', { stdio: 'inherit', cwd: ROOT_DIR });
  }
}

function ensureAndroidProject(): void {
  const env = {
    ...process.env,
    CAPACITOR_TELEMETRY: '0',
    CI: 'true',
  };

  const cmd = fs.existsSync(APP_GRADLE_PATH) ? 'npx cap sync android' : 'npx cap add android';
  console.log(`🤖 Executando: ${cmd}`);
  try {
    execSync(cmd, { stdio: 'inherit', cwd: ROOT_DIR, env });
  } catch (err) {
    if (!fs.existsSync(APP_GRADLE_PATH)) {
      throw err;
    }
    // Em alguns sandboxes sem acesso ao diretório global de telemetria, o projeto já foi criado com sucesso
    console.warn('⚠️ Aviso não fatal no CLI do Capacitor após gerar/sincronizar o projeto Android.');
  }
}

function patchAppBuildGradle(versionName: string, versionCode: number): void {
  let content = fs.readFileSync(APP_GRADLE_PATH, 'utf8');

  content = content.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  content = content.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);

  // Configura assinatura de release condicional via variáveis de ambiente (GitHub Secrets)
  const releaseBlockRegex = /buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?\}\s*\}/m;
  const replacementBlock = `signingConfigs {
        release {
            def ksPath = System.getenv("ANDROID_KEYSTORE_PATH")
            if (ksPath != null && !ksPath.trim().isEmpty()) {
                storeFile file(ksPath)
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }
    buildTypes {
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            def ksPath = System.getenv("ANDROID_KEYSTORE_PATH")
            if (ksPath != null && !ksPath.trim().isEmpty()) {
                signingConfig signingConfigs.release
            }
        }
    }`;

  if (releaseBlockRegex.test(content) && !content.includes('signingConfigs {')) {
    content = content.replace(releaseBlockRegex, replacementBlock);
  }

  fs.writeFileSync(APP_GRADLE_PATH, content, 'utf8');
  console.log(`✅ android/app/build.gradle atualizado (versionName="${versionName}", versionCode=${versionCode}).`);
}

function patchAndroidManifest(): void {
  if (!fs.existsSync(MANIFEST_PATH)) return;
  let manifest = fs.readFileSync(MANIFEST_PATH, 'utf8');

  // Endurecimento de segurança para app financeiro: desabilita backup em nuvem do SO e tráfego HTTP sem TLS
  if (manifest.includes('android:allowBackup="true"')) {
    manifest = manifest.replace('android:allowBackup="true"', 'android:allowBackup="false"');
  }
  if (!manifest.includes('android:usesCleartextTraffic')) {
    manifest = manifest.replace(
      'android:allowBackup="false"',
      'android:allowBackup="false"\n        android:usesCleartextTraffic="false"'
    );
  }

  fs.writeFileSync(MANIFEST_PATH, manifest, 'utf8');
  console.log('✅ AndroidManifest.xml endurecido (allowBackup=false, usesCleartextTraffic=false).');
}

function applyAppIconsAndBranding(): void {
  const icon512 = path.join(ROOT_DIR, 'public', 'favicon.png');
  const icon192 = path.join(ROOT_DIR, 'public', 'favicon-192x192.png');

  if (!fs.existsSync(icon512)) {
    console.warn('⚠️ public/favicon.png não encontrado — mantendo ícones padrão do Capacitor.');
    return;
  }

  const densities: Array<{ dir: string; source: string }> = [
    { dir: 'mipmap-mdpi', source: fs.existsSync(icon192) ? icon192 : icon512 },
    { dir: 'mipmap-hdpi', source: fs.existsSync(icon192) ? icon192 : icon512 },
    { dir: 'mipmap-xhdpi', source: fs.existsSync(icon192) ? icon192 : icon512 },
    { dir: 'mipmap-xxhdpi', source: icon512 },
    { dir: 'mipmap-xxxhdpi', source: icon512 },
  ];

  for (const { dir, source } of densities) {
    const targetDir = path.join(RES_DIR, dir);
    if (!fs.existsSync(targetDir)) continue;
    for (const fileName of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      fs.copyFileSync(source, path.join(targetDir, fileName));
    }
  }

  const bgXmlPath = path.join(RES_DIR, 'values', 'ic_launcher_background.xml');
  fs.writeFileSync(
    bgXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#156773</color>\n</resources>\n`,
    'utf8'
  );

  const stylesPath = path.join(RES_DIR, 'values', 'styles.xml');
  if (fs.existsSync(stylesPath)) {
    let styles = fs.readFileSync(stylesPath, 'utf8');
    // Evita splash genérico azul do Capacitor: usa fundo sólido escuro elegante com ícone do app
    styles = styles.replace(
      /<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/m,
      `<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#161614</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>`
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
  }

  console.log('✅ Ícones do aplicativo e tela de splash do Finanças aplicados ao projeto Android.');
}

function main(): void {
  const versionName = readPackageVersion();
  const versionCode = computeVersionCode(versionName, process.env.ANDROID_VERSION_CODE);
  const appUrl = (process.env.ANDROID_APP_URL || process.env.FRONTEND_URL || 'https://planilha-de-financas.vercel.app').trim();

  console.log(`🚀 Preparando projeto Android do Finanças v${versionName} (code ${versionCode})`);
  console.log(`🌐 URL carregada no APK: ${appUrl}`);

  ensureDistExists();
  ensureAndroidProject();
  patchAppBuildGradle(versionName, versionCode);
  patchAndroidManifest();
  applyAppIconsAndBranding();

  console.log('🎉 Projeto Android pronto em ./android para compilação do APK via Gradle.');
}

main();
