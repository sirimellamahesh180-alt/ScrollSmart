import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { requireAdminPermission } from "./access.js";

const db = getFirestore();

export const provisionAdmin = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "manage_admins");
  const email = typeof request.data?.email === "string" ? request.data.email.trim().toLowerCase() : "";
  const role = request.data?.role;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (role !== "manager" && role !== "superAdmin")) {
    throw new HttpsError("invalid-argument", "A verified email and valid role are required.");
  }
  let user;
  try {
    user = await getAuth().getUserByEmail(email);
  } catch {
    throw new HttpsError("failed-precondition", "The account must exist and be verified in Firebase Authentication.");
  }
  if (!user.emailVerified) {
    throw new HttpsError("failed-precondition", "The administrator email is not verified.");
  }
  await db.runTransaction(async (transaction) => {
    const ref = db.collection("adminUsers").doc(user!.uid);
    const prior = await transaction.get(ref);
    transaction.set(ref, {
      uid: user!.uid,
      email,
      role,
      active: true,
      provisionedBy: request.auth!.uid,
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: prior.exists ? prior.data()?.createdAt ?? FieldValue.serverTimestamp() : FieldValue.serverTimestamp(),
    }, { merge: true });
    transaction.set(db.collection("auditLogs").doc(), {
      actorUid: request.auth!.uid,
      action: "admin.provision",
      resourceType: "adminUsers",
      resourceId: user!.uid,
      metadata: { role, email },
      createdAt: Timestamp.now(),
    });
  });
  return { uid: user.uid, email, role, active: true };
});

export const setAdminStatus = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "manage_admins");
  const uid = typeof request.data?.uid === "string" ? request.data.uid : "";
  const role = request.data?.role;
  const active = request.data?.active;
  if (!uid || (role !== "manager" && role !== "superAdmin" && role !== undefined) || typeof active !== "boolean") {
    throw new HttpsError("invalid-argument", "Invalid administrator update.");
  }
  if (uid === request.auth.uid && active === false) {
    throw new HttpsError("failed-precondition", "You cannot deactivate your own administrator account.");
  }
  await db.runTransaction(async (transaction) => {
    const targetRef = db.collection("adminUsers").doc(uid);
    const target = await transaction.get(targetRef);
    if (!target.exists) throw new HttpsError("not-found", "Administrator record not found.");
    const prior = target.data()!;
    const nextRole = role ?? prior.role;
    const nextActive = active;
    if (prior.active === true && prior.role === "superAdmin" && (nextActive === false || nextRole !== "superAdmin")) {
      const snap = await transaction.get(
        db.collection("adminUsers").where("active", "==", true).where("role", "==", "superAdmin"),
      );
      if (snap.size <= 1) throw new HttpsError("failed-precondition", "The last active Super Admin cannot be removed or demoted.");
    }
    transaction.update(targetRef, {
      role: nextRole,
      active: nextActive,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: request.auth!.uid,
    });
    transaction.set(db.collection("auditLogs").doc(), {
      actorUid: request.auth!.uid,
      action: "admin.status_update",
      resourceType: "adminUsers",
      resourceId: uid,
      metadata: { role: nextRole, active: nextActive },
      createdAt: Timestamp.now(),
    });
  });
  return { uid, role: role ?? null, active };
});
