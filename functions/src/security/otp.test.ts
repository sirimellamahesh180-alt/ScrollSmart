import { describe, expect, it } from "vitest";
import { evaluateOtp, hashOtp, normalizeEmail, opaqueIdentifier, otpMatches } from "./otp.js";

describe("email OTP security helpers", () => {
  it("normalizes email before hashing", () => {
    expect(normalizeEmail("  Student@Example.com ")).toBe("student@example.com");
    expect(hashOtp("pepper", normalizeEmail("A@EXAMPLE.COM"), "123456")).toBe(
      hashOtp("pepper", normalizeEmail("a@example.com"), "123456"),
    );
  });

  it("matches the correct OTP digest and rejects a different digest", () => {
    const expected = hashOtp("server-secret", "student@example.com", "042681");
    const actual = hashOtp("server-secret", "student@example.com", "042681");
    const incorrect = hashOtp("server-secret", "student@example.com", "042682");

    expect(otpMatches(expected, actual)).toBe(true);
    expect(otpMatches(expected, incorrect)).toBe(false);
    expect(otpMatches(expected, "xyz")).toBe(false);
  });

  it("derives opaque identifiers using the server pepper", () => {
    expect(opaqueIdentifier("pepper", "email:student@example.com")).not.toContain("student");
    expect(opaqueIdentifier("pepper", "value")).not.toBe(opaqueIdentifier("other", "value"));
  });

  it("accepts a valid code and rejects invalid, expired, reused, or locked challenges", () => {
    const otpHash = hashOtp("pepper", "student@example.com", "042681");
    const challenge = { otpHash, expiresAtMs: 500, attempts: 0, consumed: false };
    const evaluate = (state: typeof challenge, otp: string, now: number) =>
      evaluateOtp(state, "pepper", "student@example.com", otp, now, 5);

    expect(evaluate(challenge, "042681", 100)).toBe("valid");
    expect(evaluate(challenge, "000000", 100)).toBe("invalid");
    expect(evaluate(challenge, "042681", 500)).toBe("expired");
    expect(evaluate({ ...challenge, consumed: true }, "042681", 100)).toBe("reused");
    expect(evaluate({ ...challenge, attempts: 5 }, "042681", 100)).toBe("locked");
  });
});
