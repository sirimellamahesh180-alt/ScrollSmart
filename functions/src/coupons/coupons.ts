import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { couponSchema } from "@scrollsmart/validation";
import { requireAdminPermission } from "../admin/access.js";

const db = getFirestore();

export const upsertCoupon = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "manage_pricing");
  const parsed = couponSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid coupon.");
  await db.collection("coupons").doc(parsed.data.code).set({
    ...parsed.data,
    usedCount: 0,
    active: true,
    updatedAt: Timestamp.now(),
  }, { merge: true });
  return { code: parsed.data.code, active: true };
});

export const validateCoupon = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const code = typeof request.data?.code === "string" ? request.data.code.trim().toUpperCase() : "";
  if (!code) throw new HttpsError("invalid-argument", "Coupon code is required.");
  const coupon = await db.collection("coupons").doc(code).get();
  if (!coupon.exists || coupon.data()?.active !== true) throw new HttpsError("not-found", "Coupon is not valid.");
  const data = coupon.data()!;
  if ((data.usedCount ?? 0) >= data.maxUses) throw new HttpsError("failed-precondition", "Coupon usage limit reached.");
  if (data.expiresAt && new Date(data.expiresAt).getTime() <= Date.now()) {
    throw new HttpsError("failed-precondition", "Coupon has expired.");
  }
  return { code, discountPercent: data.discountPercent };
});
