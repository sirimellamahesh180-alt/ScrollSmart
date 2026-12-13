import { z } from "zod";

export const emailSchema = z.email().max(254);

export const emailOtpRequestSchema = z.object({
  email: emailSchema,
});

export const emailOtpVerificationSchema = z.object({
  email: emailSchema,
  otp: z.string().regex(/^\d{6}$/, "Enter the six-digit code."),
});

export const bankChangeSchema = z.object({
  bankName: z.string().trim().min(2).max(100),
  accountNumber: z.string().regex(/^\d{9,18}$/),
  ifsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/i),
});
