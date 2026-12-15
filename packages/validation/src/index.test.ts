import { describe, expect, it } from "vitest";
import {
  aiTutorSchema,
  bankChangeSchema,
  couponSchema,
  courseSchema,
  emailOtpRequestSchema,
  emailOtpVerificationSchema,
  examSubmissionSchema,
  progressSchema,
  refundRequestSchema,
  supportTicketSchema,
} from "./index";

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

  it("validates course, progress, exam, refund, coupon, support, and tutor requests", () => {
    expect(courseSchema.safeParse({
      title: "JavaScript Foundations",
      description: "Learn JavaScript from the fundamentals.",
      category: "Programming",
      priceInPaise: 24900,
      isPaid: true,
      status: "published",
    }).success).toBe(true);
    const parsedProgress = progressSchema.safeParse({
      courseId: "course-1",
      lessonId: "lesson-1",
      positionSeconds: 20,
      durationSeconds: 100,
      completed: true,
    });
    expect(parsedProgress.success).toBe(true);
    if (parsedProgress.success) {
      expect(parsedProgress.data).toEqual({ courseId: "course-1", lessonId: "lesson-1", positionSeconds: 20 });
    }
    expect(examSubmissionSchema.safeParse({
      examId: "exam-1",
      attemptId: "attempt-1",
      answers: { "q1": 1 },
    }).success).toBe(true);
    expect(refundRequestSchema.safeParse({ paymentId: "pay-1", reason: "The course was not as described." }).success).toBe(true);
    expect(couponSchema.safeParse({ code: "SAVE20", discountPercent: 20, maxUses: 100 }).success).toBe(true);
    expect(supportTicketSchema.safeParse({ subject: "Payment help", message: "I need help checking my payment." }).success).toBe(true);
    expect(aiTutorSchema.safeParse({ message: "Explain variables" }).success).toBe(true);
  });
});
