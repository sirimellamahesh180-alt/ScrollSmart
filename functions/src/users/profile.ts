import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { profileSchema } from "@scrollsmart/validation";

const db = getFirestore();

export const getProfile = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const snapshot = await db.collection("users").doc(request.auth.uid).get();
  if (!snapshot.exists) throw new HttpsError("not-found", "Profile not found.");
  return { uid: request.auth.uid, ...snapshot.data() };
});

export const updateProfile = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const parsed = profileSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid profile details.");
  await db.collection("users").doc(request.auth.uid).set({
    uid: request.auth.uid,
    email: (await getAuth().getUser(request.auth.uid)).email ?? "",
    ...parsed.data,
    status: "active",
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  return { ok: true };
});
