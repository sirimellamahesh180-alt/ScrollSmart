import { createHmac, timingSafeEqual } from "node:crypto";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashOtp(pepper: string, normalizedEmail: string, otp: string): string {
  return createHmac("sha256", pepper).update(`${normalizedEmail}:${otp}`).digest("hex");
}

export function otpMatches(expectedHex: string, actualHex: string): boolean {
  const expected = Buffer.from(expectedHex, "hex");
  const actual = Buffer.from(actualHex, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function opaqueIdentifier(pepper: string, value: string): string {
  return createHmac("sha256", pepper).update(value).digest("hex");
}

export interface OtpChallengeState {
  otpHash?: string;
  expiresAtMs: number;
  attempts: number;
  consumed: boolean;
}

export type OtpVerificationStatus = "valid" | "invalid" | "expired" | "reused" | "locked";

export function evaluateOtp(
  challenge: OtpChallengeState,
  pepper: string,
  email: string,
  otp: string,
  now: number,
  maximumAttempts: number,
): OtpVerificationStatus {
  if (challenge.consumed) return "reused";
  if (challenge.expiresAtMs <= now) return "expired";
  if (challenge.attempts >= maximumAttempts) return "locked";
  return challenge.otpHash && otpMatches(challenge.otpHash, hashOtp(pepper, email, otp))
    ? "valid"
    : "invalid";
}
