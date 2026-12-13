import { describe, expect, it } from "vitest";
import { bankChangeSchema, emailOtpRequestSchema, emailOtpVerificationSchema } from "./index";

describe("shared request validation", () => {
  it("accepts an email and six-digit OTP but rejects malformed codes", () => {
    expect(emailOtpRequestSchema.safeParse({ email: "student@example.com" }).success).toBe(true);
    expect(emailOtpVerificationSchema.safeParse({ email: "student@example.com", otp: "123456" }).success).toBe(true);
    expect(emailOtpVerificationSchema.safeParse({ email: "student@example.com", otp: "12345" }).success).toBe(false);
  });

  it("validates bank detail request fields without relaxing account formats", () => {
    expect(bankChangeSchema.safeParse({
      bankName: "Example Bank",
      accountNumber: "123456789012",
      ifsc: "ABCD0123456",
    }).success).toBe(true);
    expect(bankChangeSchema.safeParse({
      bankName: "X",
      accountNumber: "12",
      ifsc: "invalid",
    }).success).toBe(false);
  });
});
