import { createHmac, timingSafeEqual } from "node:crypto";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";

const db = getFirestore();
const razorpayKeyId = defineSecret("RAZORPAY_KEY_ID");
const razorpayKeySecret = defineSecret("RAZORPAY_KEY_SECRET");
const razorpayWebhookSecret = defineSecret("RAZORPAY_WEBHOOK_SECRET");

export const createRazorpayOrder = onCall({ enforceAppCheck: true, secrets: [razorpayKeyId, razorpayKeySecret] }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const courseId = typeof request.data?.courseId === "string" ? request.data.courseId : "";
  const couponCode = typeof request.data?.couponCode === "string" ? request.data.couponCode.trim().toUpperCase() : null;
  if (!courseId) throw new HttpsError("invalid-argument", "Course ID is required.");
  const course = await db.collection("courses").doc(courseId).get();
  if (!course.exists || course.data()?.status !== "published") throw new HttpsError("not-found", "Course not found.");
  let amount = course.data()?.priceInPaise;
  if (!Number.isInteger(amount) || amount <= 0) throw new HttpsError("failed-precondition", "The course price is not configured.");
  if (couponCode) {
    const coupon = await db.collection("coupons").doc(couponCode).get();
    if (!coupon.exists || coupon.data()?.active !== true) throw new HttpsError("failed-precondition", "Invalid coupon.");
    if ((coupon.data()?.usedCount ?? 0) >= coupon.data()?.maxUses) throw new HttpsError("failed-precondition", "Coupon usage limit reached.");
    amount = Math.round(amount * (100 - coupon.data()?.discountPercent) / 100);
  }
  const receipt = `${request.auth.uid.slice(0, 20)}_${courseId.slice(0, 20)}_${Date.now()}`;
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${razorpayKeyId.value()}:${razorpayKeySecret.value()}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ amount, currency: "INR", receipt }),
  });
  if (!response.ok) throw new HttpsError("unavailable", "Razorpay order creation failed.");
  const order = await response.json() as { id: string };
  await db.collection("payments").doc(order.id).set({
    uid: request.auth.uid,
    courseId,
    provider: "razorpay",
    providerPaymentId: order.id,
    amountInPaise: amount,
    currency: "INR",
    status: "created",
    couponCode,
    createdAt: Timestamp.now(),
  });
  return { orderId: order.id, amount, currency: "INR", keyId: razorpayKeyId.value() };
});

export const verifyRazorpayPayment = onCall({ enforceAppCheck: true, secrets: [razorpayKeySecret] }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const { orderId, paymentId, signature } = request.data ?? {};
  if (typeof orderId !== "string" || typeof paymentId !== "string" || typeof signature !== "string") {
    throw new HttpsError("invalid-argument", "Payment verification fields are required.");
  }
  const expected = createHmac("sha256", razorpayKeySecret.value()).update(`${orderId}|${paymentId}`).digest("hex");
  const supplied = Buffer.from(signature);
  const digest = Buffer.from(expected);
  if (supplied.length !== digest.length || !timingSafeEqual(supplied, digest)) {
    throw new HttpsError("permission-denied", "Invalid Razorpay signature.");
  }
  const payment = await db.collection("payments").doc(orderId).get();
  if (!payment.exists || payment.data()?.uid !== request.auth.uid) throw new HttpsError("permission-denied", "Payment not found.");
  await db.collection("payments").doc(orderId).set({
    providerPaymentId: paymentId,
    status: "captured",
    verifiedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  return { ok: true };
});

export const razorpayWebhook = onRequest({ secrets: [razorpayWebhookSecret] }, async (request, response) => {
  const signature = String(request.headers["x-razorpay-signature"] ?? "");
  const raw = request.rawBody;
  if (!raw) { response.status(400).send("Missing body"); return; }
  const expected = createHmac("sha256", razorpayWebhookSecret.value()).update(raw).digest("hex");
  if (signature.length !== expected.length) { response.status(401).send("Invalid signature"); return; }
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) { response.status(401).send("Invalid signature"); return; }
  const event = request.body as { event?: string; payload?: { payment?: { entity?: { order_id?: string; id?: string } } } };
  const orderId = event.payload?.payment?.entity?.order_id;
  const paymentId = event.payload?.payment?.entity?.id;
  if (event.event === "payment.captured" && orderId) {
    await db.collection("payments").doc(orderId).set({
      providerPaymentId: paymentId ?? orderId,
      status: "captured",
      webhookVerifiedAt: Timestamp.now(),
    }, { merge: true });
  }
  if (event.event === "payment.failed" && orderId) {
    await db.collection("payments").doc(orderId).set({ status: "failed", webhookVerifiedAt: Timestamp.now() }, { merge: true });
  }
  response.status(200).send("ok");
});
