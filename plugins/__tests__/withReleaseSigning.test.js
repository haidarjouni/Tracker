const { describe, expect, test } = require('@jest/globals');
const { addReleaseSigning } = require('../withReleaseSigning');

// The signing part of the SDK 58 prebuild template (android/app/build.gradle).
const TEMPLATE = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            signingConfig signingConfigs.debug
            minifyEnabled enableMinifyInReleaseBuilds
        }
    }
}`;

describe('addReleaseSigning', () => {
  test('adds a release config and uses it only for release when the key properties exist', () => {
    const out = addReleaseSigning(TEMPLATE);
    expect(out).toContain('storeFile file(TRACKER_UPLOAD_STORE_FILE)');
    expect(out).toContain("'TRACKER_UPLOAD_KEY_PASSWORD'].every { project.hasProperty(it) }");
    expect(out).toContain('release builds are signed with the DEBUG key');
    expect(out).toMatch(
      /debug \{\s*signingConfig signingConfigs\.debug\s*\}\s*release \{[\s\S]*signingConfig signingConfigs\.findByName\('release'\) \?: signingConfigs\.debug/,
    );
  });

  test('running twice changes nothing', () => {
    const once = addReleaseSigning(TEMPLATE);
    expect(addReleaseSigning(once)).toBe(once);
  });

  test('throws when the template no longer matches', () => {
    expect(() => addReleaseSigning('android { }')).toThrow(/expected template/);
  });
});
