# ScrollSmart

**Scroll • Learn • Win** — an education platform by Mahesh sirimella, Web and App Developer.

This repository contains the first implementation slices for the ScrollSmart student app, role-separated admin experiences, Firebase backend, and Android packaging. The student and admin web apps build independently. External services are intentionally **not configured**: no Firebase project, provider credential, or production dataset is included.

## Repository layout

- `apps/student` — student web experience and native Android project (`com.scrollsmart.app`)
- `apps/admin-web` — responsive admin dashboard shell
- `apps/admin` — admin Android project (`com.scrollsmart.admin`), sharing the admin web UI
- `packages/shared-types` — common role and product types
- `packages/validation` — shared Zod input schemas
- `functions` — trusted email OTP functions and server-loaded admin-role session; remaining workflows are pending
- `firestore.rules`, `storage.rules` — deny-by-default security policies
- `docs` — architecture, schema, security, and release guidance

## Start locally

Requirements: Node.js 22.12 or later and npm 10 or later.

```sh
npm ci
npm run dev:student
npm run dev:admin
```

Sign-in is enabled only after Firebase, App Check, and the OTP email-provider secrets are configured and deployed. The web apps do not simulate student records, payment data, or connected Firebase services. See [INSTALLATION.md](INSTALLATION.md) and [FIREBASE_SETUP.md](FIREBASE_SETUP.md).

## Validation

```sh
npm run typecheck
npm run build
npm test
```

The phase report and incomplete integrations are tracked in [TEST_REPORT.md](TEST_REPORT.md). This project is not production-ready.

## Owner configuration

The initial intended administrator identities are `sirimellamahesh180@gmail.com` (Super Admin), `saikrishnateegala0@gmail.com` (Manager), and `chinmypatluri007@gmail.com` (Manager). They are not granted access by this repository; provision identities only after verifying Firebase Authentication accounts via a trusted server-side process.
