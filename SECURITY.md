# Security

## Current safeguards and limitations

- Firestore and Storage rules deny all requests by default.
- Shared role types distinguish Manager and Super Admin; this is not yet a trusted authorization implementation.
- No production secrets, OTP bypass, fabricated payment confirmation, administrator grant, or bank-change success path exists in the frontend.
- No authentication, admin data API, payment integration, AI backend, notification backend, or audit logging is implemented yet.

## Required before launch

- Enforce server-side role checks on every privileged operation.
- Verify OTPs in trusted Functions with expiring, one-time, hashed codes, Secret Manager pepper, abuse controls, and resend/rate limits.
- Use Firebase App Check and least-privilege Firestore/Storage rules, covered by emulator tests.
- Validate payment signatures and webhooks, enforce idempotency, and reconcile provider state before granting entitlements.
- Require strong authentication for settlement changes; validate with the provider; record masked audit details; notify every active Super Admin only after provider confirmation.
- Ensure only Super Admins can approve/process refunds and prevent last-active-Super-Admin removal or demotion.
- Protect paid video delivery, validate learning completion and assessment results on the backend, and issue certificates only after backend eligibility checks.
- Add secret scanning, monitoring/alerts, privacy/retention controls, incident response, and an independent security review.

Never deploy this foundation as a functioning production platform. See [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md).
