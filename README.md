# Tracker

A simple Android app that tracks your body weight, waist and daily steps, and shows you which way you are really trending.

- **Weight**, logged daily: a 7-day trend line over your daily weigh-ins, the 7-day average, the change vs last week, a 4-week rate and the distance to your goal.
- **Waist**, logged weekly: latest vs previous, progress to a target, and a reminder when a week has passed.
- **Steps**, logged daily: today against your daily target, daily bars, the 7-day average and the days you hit your goal.
- **Goals**: lose, gain or maintain a weight; lose or maintain a waist size; a daily step target.
- **Charts** for every metric, with ranges from one week to all time. Touch a chart to read any day.
- **History** of every entry: edit, backdate, or swipe to delete (with Undo).
- kg / lb and cm / in, light and dark theme.

## Private and offline

Tracker has no account, no server, no ads and no tracking. It works with no internet connection. Your data is stored only on your phone. To keep it safe or move it to a new phone, use **Settings › Backup**: export writes one JSON file to a folder you choose, and import reads it back.

## Install (Android)

1. On your phone, open the [latest release](https://github.com/haidarjouni/Tracker/releases/latest) and download `tracker-<version>.apk`.
2. Open the file. Android asks you to allow installs from your browser or file manager the first time: allow it.
3. Tap **Install**, then open Tracker.

It needs Android 7.0 or newer and works on any Android phone that meets that.

**Updates**: download the new APK and install it over the old one. Your data stays. Every official release is signed with the same key, so updates install cleanly. To get notified of new versions, add this repository's URL to [Obtainium](https://github.com/ImranR98/Obtainium).

**iOS**: not tested. The code is cross-platform, but nobody has built or run it on an iPhone yet, so expect rough edges if you try.

## What's next

Tracker is growing. A strength-training log (workouts, sets, reps) is planned for the same app, and more updates will follow. Watch the repository to hear about them.

## Build it yourself

You need [Node.js](https://nodejs.org) 22.13 or newer, JDK 17 and the Android SDK (easiest through [Android Studio](https://developer.android.com/studio)), with `ANDROID_HOME` pointing at the SDK.

```bash
git clone https://github.com/haidarjouni/Tracker.git
cd Tracker
npm ci
npx expo prebuild --platform android --no-install
cd android
./gradlew app:assembleRelease          # Windows: .\gradlew.bat app:assembleRelease
```

The APK is in `android/app/build/outputs/apk/release/app-release.apk`. It is signed with a test key, so it installs and works, but it cannot update the official release (or the other way round). Uninstall one before installing the other, after exporting a backup.

To sign with your own key, add these to `~/.gradle/gradle.properties` (outside the repository; use forward slashes in the path):

```properties
TRACKER_UPLOAD_STORE_FILE=C:/path/to/your-release.jks
TRACKER_UPLOAD_KEY_ALIAS=your-alias
TRACKER_UPLOAD_STORE_PASSWORD=...
TRACKER_UPLOAD_KEY_PASSWORD=...
```

The config plugin in `plugins/withReleaseSigning.js` adds them to the build on prebuild. If any of the four is missing, the build prints a warning and signs with the test key.

### Development

```bash
APP_VARIANT=development npx expo run:android   # PowerShell: $env:APP_VARIANT='development'; npx expo run:android
npx expo start                                 # Metro only, once the dev build is installed
npm test                                       # Jest
npx tsc --noEmit                               # typecheck
npx expo lint                                  # lint
```

The development build installs as a separate app, **Tracker Dev** (`com.haidarjouni.tracker.dev`), next to the release app, so development never touches your real data.

### Windows notes

If your Windows user folder has a space in its name, native builds can fail. These fixes help:

- `JAVA_TOOL_OPTIONS=-Djdk.net.unixdomain.tmpdir=C:\some\path\without\spaces`
- Point `ANDROID_HOME` at a path without spaces, for example through a junction.
- Use CMake 4.x from the SDK Manager. Set `cmake.dir` in `android/local.properties`, and set `CMAKE_POLICY_VERSION_MINIMUM=3.5` in the environment.

## Built with

[Expo](https://expo.dev) SDK 58, React Native, TypeScript, SQLite (`expo-sqlite`), [Skia](https://shopify.github.io/react-native-skia/) charts, Reanimated and NativeWind.

## License

[MIT](LICENSE)
