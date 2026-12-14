import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { requireAdminPermission } from "../admin/access.js";

const db = getFirestore();

export const registerDeviceToken = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const token = typeof request.data?.token === "string" ? request.data.token.trim() : "";
  const platform = request.data?.platform;
  if (!token || (platform !== "android" && platform !== "web")) throw new HttpsError("invalid-argument", "Invalid device token.");
  await db.collection("deviceTokens").doc(`${request.auth.uid}_${platform}_${token.slice(-32)}`).set({
    uid: request.auth.uid,
    token,
    platform,
    updatedAt: Timestamp.now(),
  }, { merge: true });
  return { ok: true };
});

export const markNotificationRead = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const id = typeof request.data?.notificationId === "string" ? request.data.notificationId : "";
  if (!id) throw new HttpsError("invalid-argument", "Notification ID is required.");
  const ref = db.collection("notifications").doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists || snapshot.data()?.uid !== request.auth.uid) throw new HttpsError("permission-denied", "Notification not found.");
  await ref.update({ read: true });
  return { ok: true };
});

export const sendAdminNotification = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "manage_notifications");
  const title = typeof request.data?.title === "string" ? request.data.title.trim() : "";
  const body = typeof request.data?.body === "string" ? request.data.body.trim() : "";
  const uid = typeof request.data?.uid === "string" ? request.data.uid : null;
  if (!title || !body || title.length > 120 || body.length > 1000) throw new HttpsError("invalid-argument", "Invalid notification.");
  if (uid) {
    await db.collection("notifications").doc().set({ uid, title, body, read: false, createdAt: Timestamp.now(), type: "admin" });
  } else {
    const users = await db.collection("users").where("status", "==", "active").limit(500).get();
    await Promise.all(users.docs.map((user) => db.collection("notifications").doc().set({
      uid: user.id, title, body, read: false, createdAt: Timestamp.now(), type: "admin",
    })));
  }
  return { ok: true };
});
