export type AdminRole = "manager" | "superAdmin";

export interface AdminIdentity {
  uid: string;
  role: AdminRole;
  active: boolean;
}

export type CourseStatus = "draft" | "published" | "archived";
export type EnrollmentStatus = "active" | "expired" | "cancelled";
export type ExamAttemptStatus = "in_progress" | "submitted" | "scored";

export interface Timestamped {
  createdAt: string;
  updatedAt?: string;
}

export interface UserProfile extends Timestamped {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  photoUrl?: string;
  status: "active" | "disabled";
}

export interface Course extends Timestamped {
  id: string;
  title: string;
  description: string;
  category: string;
  priceInPaise: number;
  isPaid: boolean;
  status: CourseStatus;
  instructorName?: string;
  thumbnailUrl?: string;
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  order: number;
}

export interface Lesson extends Timestamped {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  order: number;
  videoUrl?: string;
  durationSeconds: number;
  isFreePreview: boolean;
}

export interface Enrollment extends Timestamped {
  id: string;
  uid: string;
  courseId: string;
  status: EnrollmentStatus;
  source: "purchase" | "free" | "admin";
}

export interface LearningProgress {
  id: string;
  uid: string;
  courseId: string;
  lessonId: string;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAt: string;
}

export interface ExamQuestion {
  id: string;
  examId: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  points: number;
}

export interface ExamAttempt {
  id: string;
  uid: string;
  examId: string;
  courseId: string;
  status: ExamAttemptStatus;
  answers: Record<string, number>;
  score: number;
  maxScore: number;
  startedAt: string;
  submittedAt?: string;
  attemptNumber: number;
}

export interface Certificate {
  id: string;
  uid: string;
  courseId: string;
  verificationCode: string;
  issuedAt: string;
  pdfUrl?: string;
}

export interface Payment {
  id: string;
  uid: string;
  provider: "razorpay" | "google_play";
  providerPaymentId: string;
  amountInPaise: number;
  currency: "INR";
  status: "created" | "captured" | "failed" | "refunded";
  couponCode?: string;
  createdAt: string;
}

export interface RefundRequest {
  id: string;
  paymentId: string;
  uid: string;
  reason: string;
  status: "pending" | "approved" | "rejected" | "executed";
  requestedByUid: string;
  approvedByUid?: string;
}

export interface SupportTicket {
  id: string;
  uid: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  createdAt: string;
  updatedAt?: string;
}

export interface CommunityPost {
  id: string;
  uid: string;
  courseId?: string;
  content: string;
  status: "active" | "hidden" | "removed";
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actorUid: string;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface FirebaseConfiguration {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export interface PlanPrice {
  id: string;
  name: "Basic" | "Standard" | "Premium";
  amountInPaise: number;
  billingPeriod: string | null;
}

export const initialPlanPrices: readonly PlanPrice[] = [
  { id: "basic", name: "Basic", amountInPaise: 24_900, billingPeriod: null },
  { id: "standard", name: "Standard", amountInPaise: 65_000, billingPeriod: null },
  { id: "premium", name: "Premium", amountInPaise: 132_500, billingPeriod: null },
];
