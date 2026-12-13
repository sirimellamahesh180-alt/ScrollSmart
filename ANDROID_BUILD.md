# Android builds

The student Capacitor identity is `com.scrollsmart.app`; the separate admin app identity is `com.scrollsmart.admin`. Native Capacitor Android projects and Gradle wrappers are included. Android SDK/adb/sdkmanager were not present in the development environment, so no APK/AAB has been built here.

After installing Android Studio, Android SDK, and a compatible JDK:

1. Install dependencies with `npm ci`.
2. Build the target web workspace with `npm run build --workspace @scrollsmart/student` or `npm run build --workspace @scrollsmart/admin-web`.
3. Synchronize the Capacitor Android platform using the installed CLI and the app's config.
4. Open the generated Android project in Android Studio, configure signing locally, and build/debug the APK or AAB.

Do not commit signing keys, `local.properties`, Firebase service credentials, or generated release APKs.

Neither APK nor AAB generation has been performed or verified locally. GitHub Actions is configured to compile unsigned debug APKs on CI; a release build still requires signing and device/release testing.
