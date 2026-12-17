import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const ROOT_DIR = process.cwd();
const ANDROID_DIR = path.join(ROOT_DIR, 'android');
const ROOT_GRADLE_PATH = path.join(ANDROID_DIR, 'build.gradle');
const APP_GRADLE_PATH = path.join(ANDROID_DIR, 'app', 'build.gradle');
const PROGUARD_PATH = path.join(ANDROID_DIR, 'app', 'proguard-rules.pro');
const GRADLE_PROPS_PATH = path.join(ANDROID_DIR, 'gradle.properties');
const MANIFEST_PATH = path.join(ANDROID_DIR, 'app', 'src', 'main', 'AndroidManifest.xml');
const RES_DIR = path.join(ANDROID_DIR, 'app', 'src', 'main', 'res');
const JAVA_SRC_DIR = path.join(ANDROID_DIR, 'app', 'src', 'main', 'java');

function readPackageVersion(): string {
  const pkgPath = path.join(ROOT_DIR, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
  return (pkg.version || '1.0.0').trim();
}

export function computeVersionCode(
  versionName: string,
  override?: string,
  buildNumber?: string
): number {
  const parsedOverride = Number(override);
  if (override && Number.isInteger(parsedOverride) && parsedOverride > 0) {
    return parsedOverride;
  }
  const [major = 1, minor = 0, patch = 0] = versionName
    .split('-')[0]
    .split('.')
    .map((part) => parseInt(part, 10) || 0);
  const parsedBuild = Number(buildNumber);
  const safeBuild =
    buildNumber && Number.isInteger(parsedBuild) && parsedBuild > 0
      ? Math.min(parsedBuild, 9999)
      : 0;
  // Base monotônica (ex.: v3.0.0 + run #45 => 3000045) — sempre crescente e acima dos builds legados (30000)
  return Math.max(1, major * 1_000_000 + minor * 10_000 + patch * 100 + safeBuild);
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
        ANDROID_BUILD: 'true',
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

function patchRootBuildGradle(): void {
  if (!fs.existsSync(ROOT_GRADLE_PATH)) return;
  let content = fs.readFileSync(ROOT_GRADLE_PATH, 'utf8');
  const mirrorUrl = 'https://maven-central.storage-download.googleapis.com/maven2/';
  if (content.includes(mirrorUrl)) return;

  // Prioriza o mirror oficial do Google para o Maven Central (evita HTTP 429 em IPs compartilhados de CI)
  content = content.replace(
    /mavenCentral\(\)/g,
    `maven { url = uri('${mirrorUrl}') }\n        mavenCentral()`
  );
  fs.writeFileSync(ROOT_GRADLE_PATH, content, 'utf8');
  console.log('✅ android/build.gradle configurado com mirror Google do Maven Central (anti-429).');
}

function patchProguardRules(appId: string): void {
  const marker = '# Finanças Capacitor R8 Keep Rules';
  const existing = fs.existsSync(PROGUARD_PATH) ? fs.readFileSync(PROGUARD_PATH, 'utf8') : '';
  if (existing.includes(marker)) return;

  const rules = `
${marker}
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep class androidx.credentials.** { *; }
-keep class ${appId}.GooglePasswordManagerPlugin { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.annotation.PluginMethod <methods>;
    @android.webkit.JavascriptInterface <methods>;
}
-dontwarn com.getcapacitor.**
-dontwarn androidx.credentials.**
`;

  fs.writeFileSync(PROGUARD_PATH, `${existing.trimEnd()}\n${rules}`, 'utf8');
  console.log('✅ proguard-rules.pro configurado para R8 seguro com Capacitor + Android Credential Manager.');
}

function patchAppBuildGradle(versionName: string, versionCode: number): void {
  let content = fs.readFileSync(APP_GRADLE_PATH, 'utf8');

  content = content.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  content = content.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);

  // Configura assinatura fixa (release via GitHub Secrets e debug via keystore persistida) + R8 (minify + shrinkResources)
  const releaseBlockRegex = /buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?\}\s*\}/m;
  const replacementBlock = `signingConfigs {
        debug {
            def debugKsPath = System.getenv("ANDROID_DEBUG_KEYSTORE_PATH")
            if (debugKsPath != null && !debugKsPath.trim().isEmpty()) {
                storeFile file(debugKsPath)
                storePassword System.getenv("ANDROID_DEBUG_KEYSTORE_PASSWORD") ?: "android"
                keyAlias System.getenv("ANDROID_DEBUG_KEY_ALIAS") ?: "androiddebugkey"
                keyPassword System.getenv("ANDROID_DEBUG_KEY_PASSWORD") ?: "android"
            }
        }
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
        debug {
            signingConfig signingConfigs.debug
        }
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

  // Adiciona bibliotecas oficiais AndroidX Credential Manager para integração nativa com o Google Password Manager
  if (!content.includes('androidx.credentials:credentials:')) {
    content = content.replace(
      'implementation project(\':capacitor-android\')',
      `implementation project(':capacitor-android')
    implementation "androidx.credentials:credentials:1.5.0"
    implementation "androidx.credentials:credentials-play-services-auth:1.5.0"`
    );
  }

  fs.writeFileSync(APP_GRADLE_PATH, content, 'utf8');
  console.log(`✅ android/app/build.gradle atualizado (versionName="${versionName}", versionCode=${versionCode}, R8 + Credential Manager).`);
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

function patchAssetStatements(appOrigin: string): void {
  const stringsPath = path.join(RES_DIR, 'values', 'strings.xml');
  if (!fs.existsSync(stringsPath)) return;

  let cleanOrigin = 'https://www.osfinance.com.br';
  try {
    cleanOrigin = new URL(appOrigin).origin;
  } catch {
    // mantém origem padrão válida
  }

  const origins = new Set<string>([cleanOrigin]);
  try {
    const parsed = new URL(cleanOrigin);
    if (parsed.hostname.startsWith('www.')) {
      origins.add(`${parsed.protocol}//${parsed.hostname.slice(4)}`);
    }
  } catch {
    // ignora
  }

  const extraOrigins = (process.env.ANDROID_ASSET_ORIGINS || '')
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const raw of extraOrigins) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:') origins.add(parsed.origin);
    } catch {
      // ignora origem inválida
    }
  }

  const statementEntries = Array.from(origins).map(
    (origin) => `{\\"include\\": \\"${origin}/.well-known/assetlinks.json\\"}`
  );
  const statementValue = `[${statementEntries.join(', ')}]`;
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');

  if (stringsXml.includes('name="asset_statements"')) {
    stringsXml = stringsXml.replace(
      /<string name="asset_statements"[^>]*>[\s\S]*?<\/string>/,
      `<string name="asset_statements" translatable="false">${statementValue}</string>`
    );
  } else {
    stringsXml = stringsXml.replace(
      '</resources>',
      `    <string name="asset_statements" translatable="false">${statementValue}</string>\n</resources>`
    );
  }

  fs.writeFileSync(stringsPath, stringsXml, 'utf8');
}

function patchAndroidManifest(appOrigin: string): void {
  if (!fs.existsSync(MANIFEST_PATH)) return;
  writeNetworkSecurityConfig();
  patchAssetStatements(appOrigin);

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

  // Vincula o APK ao domínio web via Digital Asset Links (compartilhamento de senhas com o Google Password Manager)
  if (!manifest.includes('android:name="asset_statements"')) {
    manifest = manifest.replace(
      '</application>',
      `        <meta-data\n            android:name="asset_statements"\n            android:resource="@string/asset_statements" />\n    </application>`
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
  console.log('✅ AndroidManifest.xml endurecido (TLS estrito, allowBackup=false, adjustResize, asset_statements).');
}

function injectGooglePasswordManagerPlugin(appId: string): void {
  const pkgPath = path.join(JAVA_SRC_DIR, ...appId.split('.'));
  if (!fs.existsSync(pkgPath)) {
    console.warn(`⚠️ Diretório Java do pacote não encontrado em ${pkgPath} — pulando plugin Credential Manager.`);
    return;
  }

  const pluginJava = `package ${appId};

import android.app.Activity;
import android.os.CancellationSignal;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.CreateCredentialResponse;
import androidx.credentials.CreatePasswordRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.GetPasswordOption;
import androidx.credentials.PasswordCredential;
import androidx.credentials.exceptions.CreateCredentialException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "GooglePasswordManager")
public class GooglePasswordManagerPlugin extends Plugin {

    @PluginMethod
    public void getPassword(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            JSObject ret = new JSObject();
            ret.put("found", false);
            call.resolve(ret);
            return;
        }

        try {
            CredentialManager credentialManager = CredentialManager.create(activity);
            GetPasswordOption passwordOption = new GetPasswordOption();
            GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(passwordOption)
                .build();

            credentialManager.getCredentialAsync(
                activity,
                request,
                new CancellationSignal(),
                ContextCompat.getMainExecutor(activity),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(@NonNull GetCredentialResponse result) {
                        Credential credential = result.getCredential();
                        JSObject ret = new JSObject();
                        if (credential instanceof PasswordCredential) {
                            PasswordCredential pc = (PasswordCredential) credential;
                            ret.put("found", true);
                            ret.put("username", pc.getId());
                            ret.put("password", pc.getPassword());
                        } else {
                            ret.put("found", false);
                        }
                        call.resolve(ret);
                    }

                    @Override
                    public void onError(@NonNull GetCredentialException e) {
                        JSObject ret = new JSObject();
                        ret.put("found", false);
                        ret.put("cancelled", true);
                        call.resolve(ret);
                    }
                }
            );
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("found", false);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void savePassword(PluginCall call) {
        Activity activity = getActivity();
        String username = call.getString("username", "");
        String password = call.getString("password", "");

        if (activity == null || username == null || username.isEmpty() || password == null || password.isEmpty()) {
            JSObject ret = new JSObject();
            ret.put("saved", false);
            call.resolve(ret);
            return;
        }

        try {
            CredentialManager credentialManager = CredentialManager.create(activity);
            CreatePasswordRequest request = new CreatePasswordRequest(username, password);

            credentialManager.createCredentialAsync(
                activity,
                request,
                new CancellationSignal(),
                ContextCompat.getMainExecutor(activity),
                new CredentialManagerCallback<CreateCredentialResponse, CreateCredentialException>() {
                    @Override
                    public void onResult(@NonNull CreateCredentialResponse result) {
                        JSObject ret = new JSObject();
                        ret.put("saved", true);
                        call.resolve(ret);
                    }

                    @Override
                    public void onError(@NonNull CreateCredentialException e) {
                        JSObject ret = new JSObject();
                        ret.put("saved", false);
                        call.resolve(ret);
                    }
                }
            );
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("saved", false);
            call.resolve(ret);
        }
    }
}
`;

  fs.writeFileSync(path.join(pkgPath, 'GooglePasswordManagerPlugin.java'), pluginJava, 'utf8');

  const mainActivityPath = path.join(pkgPath, 'MainActivity.java');
  const mainActivityJava = `package ${appId};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GooglePasswordManagerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
  fs.writeFileSync(mainActivityPath, mainActivityJava, 'utf8');
  console.log('✅ Plugin nativo GooglePasswordManager (Android Credential Manager) injetado e registrado na MainActivity.');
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
  const versionCode = computeVersionCode(
    versionName,
    process.env.ANDROID_VERSION_CODE,
    process.env.ANDROID_BUILD_NUMBER || process.env.GITHUB_RUN_NUMBER
  );
  const appId = (process.env.ANDROID_APP_ID || 'app.planilhafinancas.mobile').trim();
  const apiBaseUrl = (
    process.env.VITE_API_BASE_URL ||
    process.env.ANDROID_APP_URL ||
    process.env.FRONTEND_URL ||
    'https://www.osfinance.com.br'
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
  patchRootBuildGradle();
  patchProguardRules(appId);
  patchAppBuildGradle(versionName, versionCode);
  patchAndroidManifest(apiBaseUrl);
  injectGooglePasswordManagerPlugin(appId);
  applyAppIconsAndBranding();

  console.log('🎉 Projeto Android pronto em ./android para compilação do APK via Gradle.');
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  main();
}
