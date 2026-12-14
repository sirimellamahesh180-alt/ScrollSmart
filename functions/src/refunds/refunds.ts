import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { refundRequestSchema } from "@scrollsmart/validation";
import { requireAdminPermission } from "../admin/access.js";

const db = getFirestore();

export const submitRefundRequest = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "submit_refund_request");
  const parsed = refundRequestSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid refund request.");
  const payment = await db.collection("payments").doc(parsed.data.paymentId).get();
  if (!payment.exists) throw new HttpsError("not-found", "Payment not found.");
  const ref = db.collection("refundRequests").doc();
  await ref.set({
    paymentId: parsed.data.paymentId,
    uid: payment.data()?.uid,
    reason: parsed.data.reason,
    status: "pending",
    requestedByUid: request.auth.uid,
    createdAt: Timestamp.now(),
  });
  return { id: ref.id, status: "pending" };
});

export const approveRefund = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "approve_refund");
  const refundId = typeof request.data?.refundId === "string" ? request.data.refundId : "";
  if (!refundId) throw new HttpsError("invalid-argument", "Refund ID is required.");
  await db.collection("refundRequests").doc(refundId).update({
    status: "approved",
    approvedByUid: request.auth.uid,
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { id: refundId, status: "approved", executionStatus: "provider_execution_required" };
});
