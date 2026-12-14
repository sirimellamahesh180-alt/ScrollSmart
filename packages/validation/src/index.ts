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

export const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/).optional(),
  photoUrl: z.url().optional(),
});

export const courseSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(5000),
  category: z.string().trim().min(2).max(80),
  priceInPaise: z.number().int().min(0).max(10_000_000),
  isPaid: z.boolean(),
  status: z.enum(["draft", "published", "archived"]),
  instructorName: z.string().trim().max(80).optional(),
  thumbnailUrl: z.url().optional(),
});

export const lessonSchema = z.object({
  courseId: z.string().min(1).max(128),
  moduleId: z.string().min(1).max(128),
  title: z.string().trim().min(2).max(160),
  order: z.number().int().min(1).max(10000),
  videoUrl: z.url().optional(),
  durationSeconds: z.number().int().min(0).max(86400),
  isFreePreview: z.boolean(),
});

export const progressSchema = z.object({
  courseId: z.string().min(1).max(128),
  lessonId: z.string().min(1).max(128),
  positionSeconds: z.number().min(0).max(86400),
  durationSeconds: z.number().min(1).max(86400),
  completed: z.boolean(),
});

export const examSubmissionSchema = z.object({
  examId: z.string().min(1).max(128),
  attemptId: z.string().min(1).max(128),
  answers: z.record(z.string(), z.number().int().min(0).max(99)),
});

export const refundRequestSchema = z.object({
  paymentId: z.string().min(1).max(128),
  reason: z.string().trim().min(10).max(2000),
});

export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{4,32}$/),
  discountPercent: z.number().int().min(1).max(100),
  maxUses: z.number().int().min(1).max(1_000_000),
  expiresAt: z.string().datetime().optional(),
});

export const supportTicketSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(5000),
});

export const communityPostSchema = z.object({
  courseId: z.string().min(1).max(128).optional(),
  content: z.string().trim().min(2).max(5000),
});

export const aiTutorSchema = z.object({
  courseId: z.string().min(1).max(128).optional(),
  lessonId: z.string().min(1).max(128).optional(),
  message: z.string().trim().min(2).max(4000),
});
