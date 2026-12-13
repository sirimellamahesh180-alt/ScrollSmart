import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { getAuth } from "firebase/auth";
import { getFunctions } from "firebase/functions";
import type { FirebaseConfiguration } from "@scrollsmart/shared-types";

const config: FirebaseConfiguration = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "",
};

const configured = Object.values(config).every(Boolean);
const app = configured ? initializeApp(config) : null;
const siteKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY;

export const adminFirebase = app
  ? {
      auth: getAuth(app),
      functions: getFunctions(app),
      appCheck: siteKey
        ? initializeAppCheck(app, {
            provider: new ReCaptchaV3Provider(siteKey),
            isTokenAutoRefreshEnabled: true,
          })
        : null,
    }
  : null;
