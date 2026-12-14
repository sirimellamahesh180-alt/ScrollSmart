import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

const db = getFirestore();

export const enrollInCourse = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const courseId = typeof request.data?.courseId === "string" ? request.data.courseId : "";
  if (!courseId) throw new HttpsError("invalid-argument", "Course ID is required.");
  const course = await db.collection("courses").doc(courseId).get();
  if (!course.exists || course.data()?.status !== "published") throw new HttpsError("not-found", "Course not found.");
  const courseData = course.data()!;
  let source: "purchase" | "free" | "admin" = "free";
  if (courseData.isPaid === true) {
    const [payment, subscription] = await Promise.all([
      db.collection("payments").where("uid", "==", request.auth.uid).where("courseId", "==", courseId).where("status", "==", "captured").limit(1).get(),
      db.collection("subscriptions").where("uid", "==", request.auth.uid).where("courseId", "==", courseId).where("status", "in", ["active", "trialing"]).limit(1).get(),
    ]);
    if (payment.empty && subscription.empty) throw new HttpsError("failed-precondition", "A verified purchase or active subscription is required.");
    source = "purchase";
  }
  const enrollmentRef = db.collection("enrollments").doc(`${request.auth.uid}_${courseId}`);
  await enrollmentRef.set({
    uid: request.auth.uid,
    courseId,
    status: "active",
    source,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  await db.collection("auditLogs").doc().set({
    actorUid: request.auth.uid,
    action: "course.enroll",
    resourceType: "courses",
    resourceId: courseId,
    metadata: { source },
    createdAt: Timestamp.now(),
  });
  return { courseId, status: "active", source };
});
