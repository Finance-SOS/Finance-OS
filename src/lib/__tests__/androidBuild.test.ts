import { describe, expect, it } from 'vitest';
import {
  ANDROID_ADAPTIVE_ICON_XML,
  ANDROID_ICON_BACKGROUND_XML,
  ANDROID_ICON_FOREGROUND_XML,
  ANDROID_ICON_MONOCHROME_XML,
  computeVersionCode,
} from '../../../scripts/prepareAndroidBuild';
import {
  buildAssetLinksJson,
  normalizeSha256Fingerprint,
} from '../../../scripts/generateAndroidKeystore';

describe('Android build versionCode & signing helpers', () => {
  describe('computeVersionCode', () => {
    it('computes a monotonic versionCode above legacy 30000 for v3.0.0', () => {
      expect(computeVersionCode('3.0.0')).toBe(3_000_000);
      expect(computeVersionCode('3.0.0', undefined, '1')).toBe(3_000_001);
      expect(computeVersionCode('3.0.0', undefined, '45')).toBe(3_000_045);
      expect(computeVersionCode('3.0.0', undefined, '46')).toBeGreaterThan(
        computeVersionCode('3.0.0', undefined, '45')
      );
    });

    it('strictly increases across patch, minor, and major bumps', () => {
      const v300 = computeVersionCode('3.0.0', undefined, '99');
      const v301 = computeVersionCode('3.0.1', undefined, '1');
      const v310 = computeVersionCode('3.1.0', undefined, '1');
      const v400 = computeVersionCode('4.0.0', undefined, '1');

      expect(v301).toBeGreaterThan(v300);
      expect(v310).toBeGreaterThan(v301);
      expect(v400).toBeGreaterThan(v310);
    });

    it('honors an explicit positive integer ANDROID_VERSION_CODE override', () => {
      expect(computeVersionCode('3.0.0', '4000123', '10')).toBe(4_000_123);
    });

    it('ignores invalid override or buildNumber values safely', () => {
      expect(computeVersionCode('3.0.0', 'abc', '-5')).toBe(3_000_000);
      expect(computeVersionCode('3.0.0-beta.1', '', '12')).toBe(3_000_012);
    });
  });

  describe('normalizeSha256Fingerprint & buildAssetLinksJson', () => {
    const sampleRaw =
      'Certificate fingerprints:\n  SHA256: aa:bb:cc:dd:ee:ff:00:11:22:33:44:55:66:77:88:99:aa:bb:cc:dd:ee:ff:00:11:22:33:44:55:66:77:88:99\n';
    const expectedFp =
      'AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99';

    it('extracts and uppercases a SHA-256 fingerprint from keytool output', () => {
      expect(normalizeSha256Fingerprint(sampleRaw)).toBe(expectedFp);
    });

    it('formats raw 64-char hex without colons', () => {
      const rawHex = expectedFp.replace(/:/g, '').toLowerCase();
      expect(normalizeSha256Fingerprint(rawHex)).toBe(expectedFp);
    });

    it('throws on invalid fingerprint input', () => {
      expect(() => normalizeSha256Fingerprint('not-a-fingerprint')).toThrow();
    });

    it('creates valid Digital Asset Links statement with URL and credential sharing relations', () => {
      const result = buildAssetLinksJson('app.planilhafinancas.mobile', sampleRaw);
      expect(result).toEqual([
        {
          relation: [
            'delegate_permission/common.handle_all_urls',
            'delegate_permission/common.get_login_creds',
          ],
          target: {
            namespace: 'android_app',
            package_name: 'app.planilhafinancas.mobile',
            sha256_cert_fingerprints: [expectedFp],
          },
        },
      ]);
    });

    it('merges without duplicating fingerprints when updating an existing package entry', () => {
      const initial = buildAssetLinksJson('app.planilhafinancas.mobile', sampleRaw);
      const mergedSame = buildAssetLinksJson('app.planilhafinancas.mobile', expectedFp, initial);
      expect(mergedSame).toHaveLength(1);
      expect(mergedSame[0].target.sha256_cert_fingerprints).toEqual([expectedFp]);

      const secondFp =
        '11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00';
      const mergedSecond = buildAssetLinksJson('app.planilhafinancas.mobile', secondFp, initial);
      expect(mergedSecond[0].target.sha256_cert_fingerprints).toEqual([expectedFp, secondFp]);
    });
  });

  describe('Android adaptive vector launcher icons', () => {
    it('defines full-bleed background, vector foreground, and monochrome layers without raster inset', () => {
      expect(ANDROID_ICON_BACKGROUND_XML).toContain('viewportWidth="108"');
      expect(ANDROID_ICON_BACKGROUND_XML).toContain('M0,0h108v108h-108z');
      expect(ANDROID_ICON_FOREGROUND_XML).toContain('android:scaleX="0.185"');
      expect(ANDROID_ICON_MONOCHROME_XML).toContain('android:fillType="evenOdd"');
      expect(ANDROID_ADAPTIVE_ICON_XML).toContain('@drawable/ic_launcher_background');
      expect(ANDROID_ADAPTIVE_ICON_XML).toContain('@drawable/ic_launcher_foreground');
      expect(ANDROID_ADAPTIVE_ICON_XML).toContain('@drawable/ic_launcher_monochrome');
      expect(ANDROID_ADAPTIVE_ICON_XML).not.toContain('ic_launcher_foreground_inset');
    });
  });
});
