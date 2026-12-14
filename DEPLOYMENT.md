# Deployment

## Prerequisites

- Firebase project and Blaze plan if Cloud Functions or Secret Manager are used.
- Firebase CLI authenticated to the intended project.
- Node.js 22.12+, Java for Emulator checks, and Android SDK only for native builds.

## Web and Functions

```sh
npm ci
npm run typecheck
npm test
npm run build
firebase use <project-id>
firebase deploy --only firestore,storage,functions,hosting
```

Deploy secrets with Firebase Secret Manager before deploying OTP/payment/tutor functions. Never place private values in `.env.local`.

## Emulator validation

```sh
npm run test:rules --workspace @scrollsmart/functions
firebase emulators:start --only firestore
```

## Android

Build from the web workspace, sync Capacitor, and open Android Studio. APK/AAB release signing requires a developer-owned keystore and credentials. No signing material is included in this repository.
