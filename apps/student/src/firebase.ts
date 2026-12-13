import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from "firebase/app-check";
import { getAuth, type Auth } from "firebase/auth";
import { getFunctions, type Functions } from "firebase/functions";
import type { FirebaseConfiguration } from "@scrollsmart/shared-types";

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  functions: Functions;
  appCheck: AppCheck | null;
}

let services: FirebaseServices | null | undefined;

export function getFirebaseServices(): FirebaseServices | null {
  if (services !== undefined) return services;
  const config: FirebaseConfiguration = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
    appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "",
  };
  if (Object.values(config).some((value) => !value)) {
    services = null;
    return services;
  }

  const app = initializeApp(config);
  const siteKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY;
  const appCheck = siteKey
    ? initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(siteKey),
        isTokenAutoRefreshEnabled: true,
      })
    : null;
  services = { app, auth: getAuth(app), functions: getFunctions(app), appCheck };
  return services;
}
