import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { progressSchema } from "@scrollsmart/validation";
import { updateProgressMetrics } from "./metrics.js";

const db = getFirestore();

export const syncLearningProgress = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const parsed = progressSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid learning progress.");
  const uid = request.auth.uid;
  const { courseId, lessonId } = parsed.data;
  const enrollmentRef = db.collection("enrollments").doc(`${uid}_${courseId}`);
  const lessonRef = db.collection("lessons").doc(lessonId);
  const progressRef = db.collection("learningProgress").doc(`${uid}_${lessonId}`);
  let completed = false;

  await db.runTransaction(async (transaction) => {
    const [enrollmentSnapshot, lessonSnapshot, progressSnapshot] = await Promise.all([
      transaction.get(enrollmentRef),
      transaction.get(lessonRef),
      transaction.get(progressRef),
    ]);
    if (!enrollmentSnapshot.exists || enrollmentSnapshot.data()?.status !== "active") {
      throw new HttpsError("permission-denied", "Enroll in this course before recording progress.");
    }
    const lesson = lessonSnapshot.data();
    const durationSeconds = lesson?.durationSeconds;
    if (!lessonSnapshot.exists || lesson?.courseId !== courseId || typeof durationSeconds !== "number" || durationSeconds < 1) {
      throw new HttpsError("not-found", "Lesson not found.");
    }

    const now = Timestamp.now();
    const prior = progressSnapshot.data();
    const metrics = updateProgressMetrics(
      {
        positionSeconds: typeof prior?.positionSeconds === "number" ? prior.positionSeconds : undefined,
        watchedSeconds: typeof prior?.watchedSeconds === "number" ? prior.watchedSeconds : undefined,
        lastHeartbeatAtMs: prior?.lastHeartbeatAt instanceof Timestamp ? prior.lastHeartbeatAt.toMillis() : undefined,
        completionVerified: prior?.completionVerified === true,
        completed: prior?.completed === true,
      },
      parsed.data.positionSeconds,
      durationSeconds,
      now.toMillis(),
    );
    completed = metrics.completed;

    transaction.set(progressRef, {
      uid,
      courseId,
      lessonId,
      positionSeconds: metrics.positionSeconds,
      durationSeconds,
      watchedSeconds: metrics.watchedSeconds,
      completed,
      completionVerified: true,
      lastHeartbeatAt: now,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  });

  return { lessonId, completed };
});
