import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ROOT_DIR = process.cwd();
const ANDROID_DIR = path.join(ROOT_DIR, 'android');
const APP_GRADLE_PATH = path.join(ANDROID_DIR, 'app', 'build.gradle');
const PROGUARD_PATH = path.join(ANDROID_DIR, 'app', 'proguard-rules.pro');
const GRADLE_PROPS_PATH = path.join(ANDROID_DIR, 'gradle.properties');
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

function ensureDistExists(apiBaseUrl: string): void {
  const distIndex = path.join(ROOT_DIR, 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    console.log('📦 Pasta dist/ não encontrada — executando build web (vite build)...');
    execSync('npx vite build', {
      stdio: 'inherit',
      cwd: ROOT_DIR,
      env: {
        ...process.env,
        VITE_API_BASE_URL: process.env.VITE_API_BASE_URL || apiBaseUrl,
      },
    });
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

function optimizeGradleProperties(): void {
  if (!fs.existsSync(GRADLE_PROPS_PATH)) return;
  let props = fs.readFileSync(GRADLE_PROPS_PATH, 'utf8');

  if (props.includes('org.gradle.jvmargs=')) {
    props = props.replace(/org\.gradle\.jvmargs=.*/g, 'org.gradle.jvmargs=-Xmx3072m -Dfile.encoding=UTF-8');
  } else {
    props += '\norg.gradle.jvmargs=-Xmx3072m -Dfile.encoding=UTF-8\n';
  }

  const additions: Array<[string, string]> = [
    ['org.gradle.parallel', 'true'],
    ['org.gradle.caching', 'true'],
    ['org.gradle.configuration-cache', 'false'],
  ];

  for (const [key, value] of additions) {
    if (!props.includes(`${key}=`)) {
      props += `${key}=${value}\n`;
    }
  }

  fs.writeFileSync(GRADLE_PROPS_PATH, props, 'utf8');
  console.log('✅ android/gradle.properties otimizado (parallel, caching e heap 3GB).');
}

function patchProguardRules(): void {
  const marker = '# Finanças Capacitor R8 Keep Rules';
  const existing = fs.existsSync(PROGUARD_PATH) ? fs.readFileSync(PROGUARD_PATH, 'utf8') : '';
  if (existing.includes(marker)) return;

  const rules = `
${marker}
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.annotation.PluginMethod <methods>;
    @android.webkit.JavascriptInterface <methods>;
}
-dontwarn com.getcapacitor.**
`;

  fs.writeFileSync(PROGUARD_PATH, `${existing.trimEnd()}\n${rules}`, 'utf8');
  console.log('✅ proguard-rules.pro configurado para R8 seguro com plugins Capacitor.');
}

function patchAppBuildGradle(versionName: string, versionCode: number): void {
  let content = fs.readFileSync(APP_GRADLE_PATH, 'utf8');

  content = content.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  content = content.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);

  // Configura assinatura de release condicional via variáveis de ambiente (GitHub Secrets) + R8 (minify + shrinkResources)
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
            minifyEnabled true
            shrinkResources true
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
  console.log(`✅ android/app/build.gradle atualizado (versionName="${versionName}", versionCode=${versionCode}, R8 ativo em release).`);
}

function writeNetworkSecurityConfig(): void {
  const xmlDir = path.join(RES_DIR, 'xml');
  fs.mkdirSync(xmlDir, { recursive: true });
  const configPath = path.join(xmlDir, 'network_security_config.xml');
  fs.writeFileSync(
    configPath,
    `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
`,
    'utf8'
  );
}

function patchAndroidManifest(): void {
  if (!fs.existsSync(MANIFEST_PATH)) return;
  writeNetworkSecurityConfig();

  let manifest = fs.readFileSync(MANIFEST_PATH, 'utf8');

  // Endurecimento de segurança para app financeiro: desabilita backup em nuvem do SO e tráfego HTTP sem TLS
  if (manifest.includes('android:allowBackup="true"')) {
    manifest = manifest.replace('android:allowBackup="true"', 'android:allowBackup="false"');
  }
  if (!manifest.includes('android:usesCleartextTraffic')) {
    manifest = manifest.replace(
      'android:allowBackup="false"',
      'android:allowBackup="false"\n        android:usesCleartextTraffic="false"\n        android:networkSecurityConfig="@xml/network_security_config"'
    );
  } else if (!manifest.includes('android:networkSecurityConfig')) {
    manifest = manifest.replace(
      'android:usesCleartextTraffic="false"',
      'android:usesCleartextTraffic="false"\n        android:networkSecurityConfig="@xml/network_security_config"'
    );
  }

  // Garante ajuste limpo do layout quando o teclado virtual do Android abrir
  if (!manifest.includes('android:windowSoftInputMode')) {
    manifest = manifest.replace(
      'android:launchMode="singleTask"',
      'android:launchMode="singleTask"\n            android:windowSoftInputMode="adjustResize"'
    );
  }

  fs.writeFileSync(MANIFEST_PATH, manifest, 'utf8');
  console.log('✅ AndroidManifest.xml endurecido (TLS estrito, allowBackup=false, adjustResize).');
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

  // Cor de fundo oficial (Ocean Teal) para ícones adaptativos
  const bgXmlPath = path.join(RES_DIR, 'values', 'ic_launcher_background.xml');
  fs.writeFileSync(
    bgXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#156773</color>\n</resources>\n`,
    'utf8'
  );

  // Drawable com margem segura (~18%) para que a máscara circular/squircle do Android 8–16 não corte o ícone
  const drawableDir = path.join(RES_DIR, 'drawable');
  fs.mkdirSync(drawableDir, { recursive: true });
  fs.writeFileSync(
    path.join(drawableDir, 'ic_launcher_foreground_inset.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<inset xmlns:android="http://schemas.android.com/apk/res/android"
    android:drawable="@mipmap/ic_launcher_foreground"
    android:inset="18%" />
`,
    'utf8'
  );

  const anydpiDir = path.join(RES_DIR, 'mipmap-anydpi-v26');
  fs.mkdirSync(anydpiDir, { recursive: true });
  const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground_inset" />
</adaptive-icon>
`;
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveIconXml, 'utf8');
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveIconXml, 'utf8');

  const stylesPath = path.join(RES_DIR, 'values', 'styles.xml');
  if (fs.existsSync(stylesPath)) {
    let styles = fs.readFileSync(stylesPath, 'utf8');
    // SplashScreen alinhado com o fundo escuro Ocean Teal + ícone com zona segura
    styles = styles.replace(
      /<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/m,
      `<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#0e252c</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/ic_launcher_foreground_inset</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>`
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
  }

  console.log('✅ Ícones adaptativos (zona segura 18%) e tela de splash do Finanças aplicados ao projeto Android.');
}

function main(): void {
  const versionName = readPackageVersion();
  const versionCode = computeVersionCode(versionName, process.env.ANDROID_VERSION_CODE);
  const apiBaseUrl = (
    process.env.VITE_API_BASE_URL ||
    process.env.ANDROID_APP_URL ||
    process.env.FRONTEND_URL ||
    'https://planilha-de-financas.vercel.app'
  ).trim();
  const useRemoteUrl = String(process.env.ANDROID_USE_REMOTE_URL || '').trim().toLowerCase() === 'true';

  console.log(`🚀 Preparando projeto Android do Finanças v${versionName} (code ${versionCode})`);
  console.log(
    useRemoteUrl
      ? `🌐 Modo remoto (server.url): ${apiBaseUrl}`
      : `⚡ Modo embarcado offline-first (bundle local + API em ${apiBaseUrl})`
  );

  ensureDistExists(apiBaseUrl);
  ensureAndroidProject();
  optimizeGradleProperties();
  patchProguardRules();
  patchAppBuildGradle(versionName, versionCode);
  patchAndroidManifest();
  applyAppIconsAndBranding();

  console.log('🎉 Projeto Android pronto em ./android para compilação do APK via Gradle.');
}

main();
