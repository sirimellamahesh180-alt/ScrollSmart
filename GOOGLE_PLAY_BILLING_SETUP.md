# Google Play Billing setup

1. Configure digital products and subscriptions in the Play Console.
2. Add required package `com.scrollsmart.app` and product IDs.
3. Create a Google Cloud service account with Android Publisher access.
4. Store the complete service account JSON in Firebase Secret Manager as `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`.
5. Use `verifyGooglePlayPurchase` after a purchase or subscription response.
6. Implement Play Real-Time Developer Notifications for renewal, cancellation, expiration, and revocation reconciliation.

The backend verifies supported purchase/subscription state and records active status. External Play Console/API credentials are required to complete live verification.
