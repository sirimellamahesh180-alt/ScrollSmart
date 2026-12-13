# Firebase setup

## Project provisioning

Create a dedicated Firebase project and enable billing, Authentication, Firestore, Storage, Functions, App Check, and Cloud Messaging as required. No project ID or credentials are committed here.

Copy `.env.example` to `.env.local` for the public Firebase web-app configuration. Firebase web config is not a substitute for authorization; do not put service-account keys, OTP peppers, Razorpay secrets, or Gemini keys in any `VITE_*` variable.

## Rules and deployment

`firebase.json` references Firestore rules/indexes, Storage rules, and the `functions` codebase. Current Firestore and Storage rules explicitly deny all access. Do not loosen them until feature-specific authorization has been implemented and emulator-tested.

Use Firebase Emulator Suite before deployment. Configure the example project and Hosting site targets for your own Firebase project, then deploy only resources whose code and rules have been reviewed:

```sh
cp .firebaserc.example .firebaserc
firebase use <your-project-id>
firebase target:apply hosting student <student-site-id>
firebase target:apply hosting admin <admin-site-id>
firebase functions:secrets:set OTP_PEPPER
firebase functions:secrets:set RESEND_API_KEY
firebase functions:secrets:set OTP_FROM_EMAIL
npm ci
npm run build
firebase emulators:start
```

Firebase Hosting targets serve the separate student and admin web builds. Cloud Functions are bundled during predeploy so shared validation code is included without depending on unpublished local workspace packages. Production deployment is blocked until rules tests pass, App Check is enforced, secrets are provisioned in Secret Manager, and monitoring is configured.

After local/emulator checks and environment-specific configuration, deploy intentionally selected resources with:

```sh
npm run build
firebase deploy --only functions,firestore:rules,storage,hosting:student,hosting:admin
```

The email OTP Functions use Secret Manager-backed parameters `OTP_PEPPER`, `RESEND_API_KEY`, and `OTP_FROM_EMAIL`. Configure these in the Firebase project (never in `.env` or source code) before deployment. `OTP_FROM_EMAIL` must be a sender address verified by Resend. The functions enforce App Check and return no OTP in their response.

For emulator-only development, copy `functions/.secret.local.example` to `functions/.secret.local` and replace the placeholders with local/test values. This file is ignored by Git and must never contain production secrets in a shared checkout.

## Admin provisioning

Verify each allowlisted identity against Firebase Authentication from a trusted process. Assign role documents only from a privileged server-side workflow. Never infer admin role from client-provided email or an editable frontend role selector.

## Data schema

The intended Firestore collections and ownership boundaries are documented in [docs/FIRESTORE_SCHEMA.md](docs/FIRESTORE_SCHEMA.md). Schemas are design guidance only; they are not yet deployed or implemented.

Configure Firestore TTL policies for `authChallenges.expiresAt` and `authRateLimits.windowEndsAt` so expired authentication and limiter records are eventually removed.
