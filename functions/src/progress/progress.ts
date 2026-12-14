import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { progressSchema } from "@scrollsmart/validation";

const db = getFirestore();

export const syncLearningProgress = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const parsed = progressSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid learning progress.");
  const enrollment = await db.collection("enrollments").doc(`${request.auth.uid}_${parsed.data.courseId}`).get();
  if (!enrollment.exists || enrollment.data()?.status !== "active") {
    throw new HttpsError("permission-denied", "Enroll in this course before recording progress.");
  }
  const progressId = `${request.auth.uid}_${parsed.data.lessonId}`;
  await db.collection("learningProgress").doc(progressId).set({
    uid: request.auth.uid,
    ...parsed.data,
    positionSeconds: Math.min(parsed.data.positionSeconds, parsed.data.durationSeconds),
    completed: parsed.data.completed || parsed.data.positionSeconds / parsed.data.durationSeconds >= 0.95,
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  return { lessonId: parsed.data.lessonId, completed: parsed.data.completed };
});
