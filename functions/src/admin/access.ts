import { getFirestore } from "firebase-admin/firestore";
import { HttpsError } from "firebase-functions/v2/https";
import type { AdminIdentity, AdminRole } from "@scrollsmart/shared-types";
import { hasAdminPermission, type AdminPermission } from "./authorization.js";

function isAdminRole(role: unknown): role is AdminRole {
  return role === "manager" || role === "superAdmin";
}

export async function requireAdminIdentity(uid: string): Promise<AdminIdentity> {
  const snapshot = await getFirestore().collection("adminUsers").doc(uid).get();
  const record = snapshot.data();
  if (!snapshot.exists || record?.active !== true || !isAdminRole(record.role)) {
    throw new HttpsError("permission-denied", "This account does not have active administrator access.");
  }
  return { uid, role: record.role, active: true };
}

export async function requireAdminPermission(
  uid: string,
  permission: AdminPermission,
): Promise<AdminIdentity> {
  const identity = await requireAdminIdentity(uid);
  if (!hasAdminPermission(identity.role, permission)) {
    throw new HttpsError("permission-denied", "This administrator role cannot perform this action.");
  }
  return identity;
}
