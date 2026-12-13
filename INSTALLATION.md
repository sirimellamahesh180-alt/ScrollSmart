# Installation

## Requirements

- Node.js 22.12 or newer and npm 10 or newer
- Git
- Firebase CLI for later backend/emulator work
- Android Studio and Android SDK for Android builds (not present in the initial development environment)

## Web development

```sh
git clone https://github.com/sirimellamahesh180-alt/ScrollSmart.git
cd ScrollSmart
npm ci
cp .env.example .env.local
npm run dev:student
```

In another terminal, run `npm run dev:admin` for the administration shell. Blank Firebase values are intentional; no app login or data calls are enabled until a Firebase project and trusted backend are configured.

## Checks

```sh
npm run typecheck
npm run build
```

Do not deploy the initial deny-all rules as if they were a complete access-control implementation. They protect data by default but block all client access until tested collection-specific rules are introduced.

## Android

The Capacitor Android projects are included. Install Android Studio/SDK and Java 21 or compatible tooling, then build the web app and synchronize its assets:

```sh
npm run build --workspace @scrollsmart/student
npm run android:sync --workspace @scrollsmart/student
```

Open `apps/student/android` in Android Studio or build its debug variant with `./gradlew assembleDebug`. For admin Android, first run `npm run build --workspace @scrollsmart/admin-web`, then `npm run android:sync --workspace @scrollsmart/admin`.
