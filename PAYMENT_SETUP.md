# Payment setup

Razorpay order creation, signature verification, and webhook handling are implemented. Live orders remain blocked until a merchant account and Firebase secrets are configured.

Before implementation/testing:

1. Create a Razorpay test account and obtain credentials through the merchant console.
2. Store private keys using Firebase Secret Manager; never use frontend environment variables for them.
3. Configure and verify webhook signing secrets server-side and implement idempotent event handling.
4. Confirm subscription periods and entitlements; price points alone do not define billing periods.
5. Confirm current Google Play Billing policy applicability for digital subscriptions and use the required billing flow for Play-distributed Android apps.
6. Confirm whether settlement bank changes are available through an authorized API. If not, require a documented merchant-console workflow; never claim an update succeeded before provider confirmation.

Payment and bank-change live verification are blocked on provider account access. The Razorpay and Google Play backend modules are not represented as production-verified.
