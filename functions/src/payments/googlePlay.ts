import { createSign } from "node:crypto";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";

const db = getFirestore();
const googleServiceAccount = defineSecret("GOOGLE_PLAY_SERVICE_ACCOUNT_JSON");

async function googleAccessToken(serviceAccountJson: string): Promise<string> {
  const account = JSON.parse(serviceAccountJson) as { client_email: string; private_key: string };
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })).toString("base64url");
  const unsigned = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  const signature = signer.sign(account.private_key).toString("base64url");
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type-jwt-bearer", assertion: `${unsigned}.${signature}` }),
  });
  if (!tokenResponse.ok) throw new HttpsError("unavailable", "Google Play authentication failed.");
  const token = await tokenResponse.json() as { access_token: string };
  return token.access_token;
}

export const verifyGooglePlayPurchase = onCall({ enforceAppCheck: true, secrets: [googleServiceAccount] }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const purchaseToken = typeof request.data?.purchaseToken === "string" ? request.data.purchaseToken : "";
  const productId = typeof request.data?.productId === "string" ? request.data.productId : "";
  const kind = request.data?.kind === "subscription" ? "subscription" : "product";
  if (!purchaseToken || !productId) throw new HttpsError("invalid-argument", "Purchase token and product ID are required.");
  const accountJson = googleServiceAccount.value();
  if (!accountJson) throw new HttpsError("failed-precondition", "Google Play service account is not configured.");
  const accessToken = await googleAccessToken(accountJson);
  const packageName = "com.scrollsmart.app";
  const url = kind === "subscription"
    ? `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`
    : `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;
  const verification = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!verification.ok) throw new HttpsError("permission-denied", "Google Play purchase could not be verified.");
  const data = await verification.json() as Record<string, unknown>;
  const purchaseState = kind === "subscription" ? data.subtype : data.purchaseState;
  const refundState = data.acknowledgementState;
  const captured = kind === "subscription"
    ? (data as { lineItems?: Array<{ expiryTime?: string }> }).lineItems?.[0]?.expiryTime
      ? new Date((data as { lineItems: Array<{ expiryTime: string }> }).lineItems[0].expiryTime).getTime() > Date.now()
      : false
    : purchaseState === 0;
  if (!captured) throw new HttpsError("failed-precondition", "Purchase is not active.");
  await db.collection(kind === "subscription" ? "subscriptions" : "payments").doc(purchaseToken.slice(-128)).set({
    uid: request.auth.uid,
    provider: "google_play",
    providerPaymentId: purchaseToken,
    productId,
    status: kind === "subscription" ? "active" : "captured",
    verifiedAt: Timestamp.now(),
  }, { merge: true });
  if (kind === "product" && refundState === 0) {
    await fetch(
      `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`,
      { method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" }, body: "{}" },
    );
  }
  return { verified: true, kind, active: captured };
});
