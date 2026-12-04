// Signs release builds with the owner's key when the TRACKER_UPLOAD_* Gradle properties exist
// (in ~/.gradle/gradle.properties, never in the repo). Without them release stays debug-signed,
// so anyone who clones the repo can still build a working APK.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// tracker-release-signing';
const PROPS = ['STORE_FILE', 'KEY_ALIAS', 'STORE_PASSWORD', 'KEY_PASSWORD'].map((p) => `'TRACKER_UPLOAD_${p}'`);

const RELEASE_CONFIG = `signingConfigs {
        ${MARKER}
        if ([${PROPS.join(', ')}].every { project.hasProperty(it) }) {
            release {
                storeFile file(TRACKER_UPLOAD_STORE_FILE)
                storePassword TRACKER_UPLOAD_STORE_PASSWORD
                keyAlias TRACKER_UPLOAD_KEY_ALIAS
                keyPassword TRACKER_UPLOAD_KEY_PASSWORD
            }
        } else {
            project.logger.warn('WARNING: TRACKER_UPLOAD_* Gradle properties not all set: release builds are signed with the DEBUG key.')
        }`;

function addReleaseSigning(gradle) {
  if (gradle.includes(MARKER)) return gradle;
  const release = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
  if (!/signingConfigs\s*\{/.test(gradle) || !release.test(gradle)) {
    // Fail loudly: a silent miss would ship a debug-signed public APK.
    throw new Error('withReleaseSigning: android/app/build.gradle no longer matches the expected template');
  }
  return gradle
    .replace(/signingConfigs\s*\{/, RELEASE_CONFIG)
    .replace(release, `$1signingConfig signingConfigs.findByName('release') ?: signingConfigs.debug`);
}

const withReleaseSigning = (config) =>
  withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = addReleaseSigning(mod.modResults.contents);
    return mod;
  });

module.exports = withReleaseSigning;
module.exports.addReleaseSigning = addReleaseSigning;
