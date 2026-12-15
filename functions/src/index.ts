import { randomInt } from "node:crypto";
import { getApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { emailOtpRequestSchema, emailOtpVerificationSchema } from "@scrollsmart/validation";
import { requireAdminIdentity } from "./admin/access.js";
import { evaluateOtp, hashOtp, normalizeEmail, opaqueIdentifier } from "./security/otp.js";

initializeApp();
const db = getFirestore(getApp());
const otpPepper = defineSecret("OTP_PEPPER");
const resendApiKey = defineSecret("RESEND_API_KEY");
const otpFromEmail = defineSecret("OTP_FROM_EMAIL");

const otpLifetimeMs = 5 * 60 * 1000;
const resendCooldownMs = 60 * 1000;
const rateWindowMs = 15 * 60 * 1000;
const maxOtpRequestsPerWindow = 5;
const maxOtpAttempts = 5;

interface RateLimitRecord {
  count?: number;
  windowEndsAt?: Timestamp;
  lastSentAt?: Timestamp;
}

export const requestEmailOtp = onCall(
  { enforceAppCheck: true, secrets: [otpPepper, resendApiKey, otpFromEmail] },
  async (request) => {
    const parsed = emailOtpRequestSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError("invalid-argument", "Enter a valid email address.");
    }

    const email = normalizeEmail(parsed.data.email);
    const pepper = otpPepper.value();
    const challengeId = opaqueIdentifier(pepper, `email:${email}`);
    const ip = request.rawRequest.ip ?? "unavailable";
    const ipLimitId = opaqueIdentifier(pepper, `ip:${ip}`);
    const challengeRef = db.collection("authChallenges").doc(challengeId);
    const emailLimitRef = db.collection("authRateLimits").doc(`email-${challengeId}`);
    const ipLimitRef = db.collection("authRateLimits").doc(`ip-${ipLimitId}`);
    const now = Date.now();
    const otp = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const otpHash = hashOtp(pepper, email, otp);

    await db.runTransaction(async (transaction) => {
      const [emailLimitSnapshot, ipLimitSnapshot] = await Promise.all([
        transaction.get(emailLimitRef),
        transaction.get(ipLimitRef),
      ]);
      const emailLimit = emailLimitSnapshot.data() as RateLimitRecord | undefined;
      const ipLimit = ipLimitSnapshot.data() as RateLimitRecord | undefined;
      const lastSentAt = emailLimit?.lastSentAt?.toMillis();
      if (lastSentAt !== undefined && now - lastSentAt < resendCooldownMs) {
        throw new HttpsError("resource-exhausted", "Please wait before requesting another code.");
      }

      const emailWindowEnd = emailLimit?.windowEndsAt?.toMillis() ?? 0;
      const emailCount = emailWindowEnd > now ? emailLimit?.count ?? 0 : 0;
      const ipWindowEnd = ipLimit?.windowEndsAt?.toMillis() ?? 0;
      const ipCount = ipWindowEnd > now ? ipLimit?.count ?? 0 : 0;
      if (emailCount >= maxOtpRequestsPerWindow || ipCount >= maxOtpRequestsPerWindow * 3) {
        throw new HttpsError("resource-exhausted", "Too many code requests. Try again later.");
      }

      const windowEndsAt = Timestamp.fromMillis(emailCount ? emailWindowEnd : now + rateWindowMs);
      transaction.set(challengeRef, {
        otpHash,
        expiresAt: Timestamp.fromMillis(now + otpLifetimeMs),
        attempts: 0,
        consumed: false,
        createdAt: FieldValue.serverTimestamp(),
      });
      transaction.set(emailLimitRef, {
        count: emailCount + 1,
        windowEndsAt,
        lastSentAt: Timestamp.fromMillis(now),
      });
      const ipWindow = Timestamp.fromMillis(ipCount ? ipWindowEnd : now + rateWindowMs);
      transaction.set(ipLimitRef, { count: ipCount + 1, windowEndsAt: ipWindow });
    });

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(10_000),
        headers: {
          Authorization: `Bearer ${resendApiKey.value()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: otpFromEmail.value(),
          to: [email],
          subject: "Your ScrollSmart verification code",
          text: `Your ScrollSmart verification code is ${otp}. It expires in five minutes. Do not share this code with anyone.`,
        }),
      });
      if (!response.ok) {
        throw new HttpsError("unavailable", "The verification email could not be delivered. Try again later.");
      }
    } catch (error) {
      await challengeRef.update({ consumed: true });
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("unavailable", "The verification email could not be delivered. Try again later.");
    }

    return { ok: true, expiresInSeconds: 300, resendAfterSeconds: 60 };
  },
);

export const verifyEmailOtp = onCall(
  { enforceAppCheck: true, secrets: [otpPepper] },
  async (request) => {
    const parsed = emailOtpVerificationSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError("invalid-argument", "Enter a valid email address and six-digit code.");
    }

    const email = normalizeEmail(parsed.data.email);
    const pepper = otpPepper.value();
    const challengeId = opaqueIdentifier(pepper, `email:${email}`);
    const challengeRef = db.collection("authChallenges").doc(challengeId);
    const now = Date.now();
    let verified = false;

    await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(challengeRef);
      if (!snapshot.exists) {
        throw new HttpsError("permission-denied", "The code is invalid or expired.");
      }
      const challenge = snapshot.data();
      if (!challenge) {
        throw new HttpsError("permission-denied", "The code is invalid or expired.");
      }
      const expiresAt = challenge?.expiresAt;
      if (!(expiresAt instanceof Timestamp)) {
        throw new HttpsError("permission-denied", "The code is invalid or expired.");
      }
      const decision = evaluateOtp(
        {
          otpHash: challenge.otpHash,
          expiresAtMs: expiresAt.toMillis(),
          attempts: challenge.attempts ?? 0,
          consumed: challenge.consumed === true,
        },
        pepper,
        email,
        parsed.data.otp,
        now,
        maxOtpAttempts,
      );
      if (decision === "reused" || decision === "expired") {
        throw new HttpsError("permission-denied", "The code is invalid or expired.");
      }
      if (decision === "locked") {
        throw new HttpsError("resource-exhausted", "Too many incorrect codes. Request a new code.");
      }
      if (decision === "invalid") {
        transaction.update(challengeRef, { attempts: FieldValue.increment(1) });
        return;
      }

      transaction.update(challengeRef, {
        consumed: true,
        otpHash: FieldValue.delete(),
        consumedAt: FieldValue.serverTimestamp(),
      });
      verified = true;
    });

    if (!verified) {
      throw new HttpsError("permission-denied", "The code is invalid or expired.");
    }

    const auth = getAuth();
    let user;
    try {
      user = await auth.getUserByEmail(email);
    } catch (error) {
      if (!(error instanceof Error) || !("code" in error) || error.code !== "auth/user-not-found") {
        throw new HttpsError("internal", "The account could not be authenticated.");
      }
      user = await auth.createUser({ email, emailVerified: true });
      await db.collection("users").doc(user.uid).set({
        email,
        createdAt: FieldValue.serverTimestamp(),
        status: "active",
      });
    }

    if (user.disabled) {
      throw new HttpsError("permission-denied", "This account is disabled.");
    }
    if (!user.emailVerified) {
      await auth.updateUser(user.uid, { emailVerified: true });
    }

    const customToken = await auth.createCustomToken(user.uid);
    return { customToken };
  },
);

export const getAdminSession = onCall({ enforceAppCheck: true }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError("unauthenticated", "Sign in to continue.");
  }

  return requireAdminIdentity(uid);
});

export * from "./admin/provisioning.js";
export * from "./users/profile.js";
export * from "./courses/catalogue.js";
export * from "./enrollments/enrollment.js";
export * from "./progress/progress.js";
export * from "./progress/myLearning.js";
export * from "./exams/exams.js";
export * from "./certificates/certificates.js";
export * from "./payments/razorpay.js";
export * from "./payments/googlePlay.js";
export * from "./refunds/refunds.js";
export * from "./coupons/coupons.js";
export * from "./settlement/bankChange.js";
export * from "./notifications/notifications.js";
export * from "./support/support.js";
export * from "./community/community.js";
export * from "./ai-tutor/tutor.js";
