# Firestore schema proposal

All records are proposals, not deployed collections. Use immutable server-generated IDs, server timestamps, validated fields, and backend-owned sensitive state. Do not place credentials, OTP plaintext, full bank account numbers, or card data in Firestore.

| Collection | Intended ownership and purpose |
|---|---|
| `users/{uid}` | Student profile, preferences, account status; owner-readable, privileged fields server-only |
| `adminUsers/{uid}` | Trusted active admin role and provisioning metadata; server-only |
| `authChallenges/{opaqueId}` | Server-only OTP HMAC, expiry, attempt count, and one-time state; enable TTL on `expiresAt` |
| `authRateLimits/{opaqueId}` | Server-only email/IP request counters and cooldowns; enable TTL on `windowEndsAt` |
| `courses/{courseId}` | Course metadata, publication state and category |
| `lessons/{lessonId}` | Course lesson metadata, ordering and protected media reference |
| `courseEnrollments/{enrollmentId}` | Student/course relationship and backend-granted access |
| `lessonProgress/{progressId}` | Per-student lesson position and validated completion |
| `quizzes/{quizId}` | Assessment configuration and passing criteria |
| `questions/{questionId}` | Private assessment question/answer key; never client-readable before submission |
| `quizAttempts/{attemptId}` | Server-scored attempt and result |
| `certificates/{certificateId}` | Server-issued unique certificate record |
| `plans/{planId}` | Configurable price, billing period and entitlements |
| `subscriptions/{subscriptionId}` | Provider-backed subscription and expiry state |
| `payments/{paymentId}` | Provider references, amount, status and reconciliation fields |
| `refundRequests/{requestId}` | Manager request, Super Admin decision, and provider outcome |
| `bankChangeRequests/{requestId}` | Masked bank metadata, provider reference, verification and operation status |
| `supportTickets/{ticketId}` | Student-owned support conversation, attachment references and status |
| `communityPosts/{postId}` | Moderated discussion content |
| `communityComments/{commentId}` | Discussion replies and moderation status |
| `notifications/{notificationId}` | Recipient-specific notification and delivery state |
| `coupons/{couponId}` | Server-validated eligibility and redemption limits |
| `auditLogs/{eventId}` | Append-only privileged action evidence with actor and server timestamp |
| `platformSettings/{settingId}` | Restricted platform configuration; sensitive reads/writes server-only |

Use explicit ownership checks and narrow fields in rules. For financial, role, scoring, progress-completion, and certificate transitions, prefer callable/HTTPS Functions rather than direct client writes. Current rules deny all access until the concrete schema and tests are implemented.
