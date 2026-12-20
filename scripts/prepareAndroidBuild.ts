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

export const ANDROID_ICON_BACKGROUND_XML = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:pathData="M0,0h108v108h-108z">
        <aapt:attr name="android:fillColor">
            <gradient
                android:startX="0"
                android:startY="0"
                android:endX="108"
                android:endY="108"
                android:type="linear">
                <item android:offset="0" android:color="#FF0D333E" />
                <item android:offset="0.55" android:color="#FF156773" />
                <item android:offset="1" android:color="#FF22A3A6" />
            </gradient>
        </aapt:attr>
    </path>
    <path
        android:pathData="M85,24m-24,0a24,24 0,1 1,48 0a24,24 0,1 1,-48 0"
        android:fillColor="#245EEAD4" />
</vector>
`;

export const ANDROID_ICON_FOREGROUND_XML = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group
        android:scaleX="0.185"
        android:scaleY="0.185"
        android:translateX="5.53"
        android:translateY="6.08">
        <!-- Subtle shadow -->
        <path
            android:pathData="M160,178 L352,178 A44,44 0 0 1 396,222 L396,342 A44,44 0 0 1 352,386 L160,386 A44,44 0 0 1 116,342 L116,222 A44,44 0 0 1 160,178 Z"
            android:fillColor="#38041920" />
        <!-- Top Flap / Card Peek -->
        <path
            android:pathData="M138,176 C138,150 158,132 184,132 L322,132 C344,132 362,150 362,172 L362,184 L138,184 Z"
            android:fillColor="#59FFFFFF" />
        <!-- Wallet Body -->
        <path
            android:pathData="M160,168 L352,168 A44,44 0 0 1 396,212 L396,332 A44,44 0 0 1 352,376 L160,376 A44,44 0 0 1 116,332 L116,212 A44,44 0 0 1 160,168 Z"
            android:fillColor="#FFFFFFFF" />
        <!-- Subtle Accent Lines -->
        <path
            android:pathData="M163,220 L245,220 A7,7 0 0 1 252,227 L252,227 A7,7 0 0 1 245,234 L163,234 A7,7 0 0 1 156,227 L156,227 A7,7 0 0 1 163,220 Z"
            android:fillColor="#3D156773" />
        <path
            android:pathData="M162,250 L210,250 A6,6 0 0 1 216,256 L216,256 A6,6 0 0 1 210,262 L162,262 A6,6 0 0 1 156,256 L156,256 A6,6 0 0 1 162,250 Z"
            android:fillColor="#29156773" />
        <!-- Clasp Strap -->
        <path
            android:pathData="M326,242 L378,242 A30,30 0 0 1 408,272 L408,272 A30,30 0 0 1 378,302 L326,302 A30,30 0 0 1 296,272 L296,272 A30,30 0 0 1 326,242 Z"
            android:fillColor="#FF144350" />
        <!-- Clasp Dot -->
        <path android:pathData="M328,272m-14,0a14,14 0,1 1,28 0a14,14 0,1 1,-28 0">
            <aapt:attr name="android:fillColor">
                <gradient
                    android:startX="314"
                    android:startY="258"
                    android:endX="342"
                    android:endY="286"
                    android:type="linear">
                    <item android:offset="0" android:color="#FF34D399" />
                    <item android:offset="1" android:color="#FF14B8A6" />
                </gradient>
            </aapt:attr>
        </path>
    </group>
</vector>
`;

export const ANDROID_ICON_MONOCHROME_XML = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group
        android:scaleX="0.185"
        android:scaleY="0.185"
        android:translateX="5.53"
        android:translateY="6.08">
        <!-- Top Flap -->
        <path
            android:pathData="M138,176 C138,150 158,132 184,132 L322,132 C344,132 362,150 362,172 L362,184 L138,184 Z"
            android:fillColor="#99FFFFFF" />
        <!-- Wallet Body with EvenOdd cutout for Clasp -->
        <path
            android:fillType="evenOdd"
            android:pathData="M160,168 L352,168 A44,44 0 0 1 396,212 L396,332 A44,44 0 0 1 352,376 L160,376 A44,44 0 0 1 116,332 L116,212 A44,44 0 0 1 160,168 Z M326,242 L378,242 A30,30 0 0 1 408,272 L408,272 A30,30 0 0 1 378,302 L326,302 A30,30 0 0 1 296,272 L296,272 A30,30 0 0 1 326,242 Z"
            android:fillColor="#FFFFFFFF" />
        <!-- Clasp Dot -->
        <path
            android:pathData="M328,272m-14,0a14,14 0,1 1,28 0a14,14 0,1 1,-28 0"
            android:fillColor="#FFFFFFFF" />
    </group>
</vector>
`;

export const ANDROID_ADAPTIVE_ICON_XML = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
`;

export function applyAppIconsAndBranding(
  resDir = RES_DIR,
  rootDir = ROOT_DIR
): void {
  const icon512 = path.join(rootDir, 'public', 'favicon.png');
  const icon192 = path.join(rootDir, 'public', 'favicon-192x192.png');

  // Ícones PNG legados (Android 7 e anteriores / API < 26)
  if (fs.existsSync(icon512)) {
    const densities: Array<{ dir: string; source: string }> = [
      { dir: 'mipmap-mdpi', source: fs.existsSync(icon192) ? icon192 : icon512 },
      { dir: 'mipmap-hdpi', source: fs.existsSync(icon192) ? icon192 : icon512 },
      { dir: 'mipmap-xhdpi', source: fs.existsSync(icon192) ? icon192 : icon512 },
      { dir: 'mipmap-xxhdpi', source: icon512 },
      { dir: 'mipmap-xxxhdpi', source: icon512 },
    ];

    for (const { dir, source } of densities) {
      const targetDir = path.join(resDir, dir);
      if (!fs.existsSync(targetDir)) continue;
      for (const fileName of ['ic_launcher.png', 'ic_launcher_round.png']) {
        fs.copyFileSync(source, path.join(targetDir, fileName));
      }
      // Remove foreground raster antigo para não conflitar com o vetor ic_launcher_foreground.xml
      const legacyFg = path.join(targetDir, 'ic_launcher_foreground.png');
      if (fs.existsSync(legacyFg)) {
        fs.unlinkSync(legacyFg);
      }
    }
  } else {
    console.warn('⚠️ public/favicon.png não encontrado — mantendo PNGs legados padrão do Capacitor.');
  }

  // Cor sólida fallback (Ocean Teal)
  const bgXmlPath = path.join(resDir, 'values', 'ic_launcher_background.xml');
  fs.mkdirSync(path.dirname(bgXmlPath), { recursive: true });
  fs.writeFileSync(
    bgXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F3B46</color>\n</resources>\n`,
    'utf8'
  );

  // Remove recursos qualificados do template padrão do Capacitor (ex.: drawable-v24/ic_launcher_foreground.xml,
  // que contém o robô genérico do Android e tem precedência sobre res/drawable/ em todos os aparelhos API 24+).
  if (fs.existsSync(resDir)) {
    const qualifiedIconFiles = [
      'ic_launcher_foreground.xml',
      'ic_launcher_foreground.png',
      'ic_launcher_background.xml',
      'ic_launcher_background.png',
      'ic_launcher_monochrome.xml',
      'ic_launcher_foreground_inset.xml',
    ];
    for (const entry of fs.readdirSync(resDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || !entry.name.startsWith('drawable-')) continue;
      const qualifiedDir = path.join(resDir, entry.name);
      for (const fileName of qualifiedIconFiles) {
        const candidate = path.join(qualifiedDir, fileName);
        if (fs.existsSync(candidate)) {
          fs.unlinkSync(candidate);
        }
      }
    }
  }

  // Ícones vetoriais adaptativos (full-bleed gradiente + emblema da carteira centralizado na zona segura + monocromático Material You)
  const drawableDir = path.join(resDir, 'drawable');
  fs.mkdirSync(drawableDir, { recursive: true });
  fs.writeFileSync(path.join(drawableDir, 'ic_launcher_background.xml'), ANDROID_ICON_BACKGROUND_XML, 'utf8');
  fs.writeFileSync(path.join(drawableDir, 'ic_launcher_foreground.xml'), ANDROID_ICON_FOREGROUND_XML, 'utf8');
  fs.writeFileSync(path.join(drawableDir, 'ic_launcher_monochrome.xml'), ANDROID_ICON_MONOCHROME_XML, 'utf8');

  const legacyInsetPath = path.join(drawableDir, 'ic_launcher_foreground_inset.xml');
  if (fs.existsSync(legacyInsetPath)) {
    fs.unlinkSync(legacyInsetPath);
  }

  const anydpiDir = path.join(resDir, 'mipmap-anydpi-v26');
  fs.mkdirSync(anydpiDir, { recursive: true });
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), ANDROID_ADAPTIVE_ICON_XML, 'utf8');
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), ANDROID_ADAPTIVE_ICON_XML, 'utf8');

  const stylesPath = path.join(resDir, 'values', 'styles.xml');
  if (fs.existsSync(stylesPath)) {
    let styles = fs.readFileSync(stylesPath, 'utf8');
    // SplashScreen alinhado com o fundo escuro Ocean Teal + emblema vetorial limpo (sem borda dupla)
    styles = styles.replace(
      /<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/m,
      `<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#0F3B46</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>`
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
  }

  console.log('✅ Ícones adaptativos vetoriais (full-bleed + zona segura + monocromático Material You) e splash screen aplicados ao Android.');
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
