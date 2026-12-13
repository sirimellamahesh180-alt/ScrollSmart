# Test report

## Phase 1 — Foundation: PASS

- Existing repository inspected; only the product README was present. No Firebase credentials or assets were overwritten.
- Student/admin workspaces, shared packages, Firebase templates, deny-all rules, CI, and required setup/security documents are present.
- Student (`com.scrollsmart.app`) and admin (`com.scrollsmart.admin`) native Android source projects generated.

## Phase 2 — Authentication and roles: PARTIAL

- Trusted callable Functions implement six-digit email OTP creation, five-minute expiry, 60-second resend cooldown, one-time verification, HMAC hashing with Secret Manager pepper, App Check enforcement, email/IP request limits, and Firebase custom-token sign-in.
- Admin access is loaded from trusted `adminUsers/{uid}` records; frontend email comparisons do not grant roles.
- Unit tests cover valid/invalid/expired/reused/locked OTP states and Manager/Super Admin permission boundaries.
- Firebase Emulator and live email delivery tests are blocked: Firebase project/App Check setup and Resend secrets/sender verification are unavailable.
- Admin account provisioning/deactivation endpoints and enforcement of the last-Super-Admin invariant in a transaction are not implemented.

## Executed validation

- **PASS** — `npm run typecheck` — student/admin apps and Functions.
- **PASS** — `npm test` — 9 unit tests across OTP, role-permission primitives, and shared input schemas.
- **PASS** — `npm run build` — student/admin production bundles and Functions compile.
- **PASS** — `npm audit --audit-level=moderate` — no known dependency vulnerabilities at the time checked.
- **BLOCKED** — Android APK/AAB compilation: Android SDK/adb/sdkmanager were unavailable. CI Android compilation is configured but has not run.
- **BLOCKED** — Firebase/provider deployment and end-to-end testing: project credentials, merchant access, verified email sender, and Gemini secret are unavailable.

## Remaining phases

- **Phase 3 — NOT IMPLEMENTED:** Course catalogue, enrollments, lessons, progress, quizzes, exams, and certificates.
- **Phase 4 — PARTIAL:** Responsive admin dashboard/login shell and server-verified role session are present; student operations, content management, reporting, moderation, support, and admin mutations are not implemented.
- **Phase 5 — BLOCKED / NOT IMPLEMENTED:** Razorpay, Google Play Billing, subscriptions, refunds, provider-verified bank changes, and Super Admin bank-change notifications need provider accounts and trusted operations.
- **Phase 6 — NOT IMPLEMENTED:** Gemini tutor and FCM notification delivery.
- **Phase 7 — PARTIAL:** Web and Functions builds/tests pass; Android source exists; source ZIP was created and integrity-checked. Native compilation, Firebase security-rule emulator tests, deployment, and release signing remain pending.

No unimplemented integration is represented as connected or passing.
