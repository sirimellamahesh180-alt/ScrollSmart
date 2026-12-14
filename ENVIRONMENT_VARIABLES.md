# Environment variables

## Public web variables

Use `.env.local` only for Vite public Firebase configuration:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_APPCHECK_SITE_KEY`

## Secret Manager variables

Never expose these to web or Android builds:

- `OTP_PEPPER`
- `RESEND_API_KEY`
- `OTP_FROM_EMAIL`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`
- `GEMINI_API_KEY`
