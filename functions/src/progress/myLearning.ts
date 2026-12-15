import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

const db = getFirestore();

export interface MyLearningCourse {
  id: string;
  title: string;
  description: string;
  category: string;
  instructorName?: string;
  thumbnailUrl?: string;
  totalLessons: number;
  completedLessons: number;
  completionPercent: number;
  lastLessonId?: string;
  lastLessonTitle?: string;
  lastPositionSeconds?: number;
  lastUpdatedAt?: string;
}

export const getMyLearning = onCall({ enforceAppCheck: true }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to view your learning.");

  const enrollments = await db.collection("enrollments")
    .where("uid", "==", uid)
    .where("status", "==", "active")
    .limit(50)
    .get();

  const learning = await Promise.all(enrollments.docs.map(async (enrollment) => {
    const { courseId } = enrollment.data();
    if (typeof courseId !== "string" || !courseId) return null;

    const [courseSnapshot, lessonsSnapshot, progressSnapshot] = await Promise.all([
      db.collection("courses").doc(courseId).get(),
      db.collection("lessons").where("courseId", "==", courseId).get(),
      db.collection("learningProgress")
        .where("uid", "==", uid)
        .where("courseId", "==", courseId)
        .orderBy("updatedAt", "desc")
        .get(),
    ]);
    if (!courseSnapshot.exists) return null;

    const course = courseSnapshot.data()!;
    const completedLessons = progressSnapshot.docs.filter((doc) => {
      const progress = doc.data();
      return progress.completionVerified === true && progress.completed === true;
    }).length;
    const totalLessons = lessonsSnapshot.size;
    const latestProgress = progressSnapshot.docs[0]?.data();
    const latestLessonId = typeof latestProgress?.lessonId === "string" ? latestProgress.lessonId : undefined;
    const latestLesson = latestLessonId ? lessonsSnapshot.docs.find((doc) => doc.id === latestLessonId)?.data() : undefined;
    const updatedAt = latestProgress?.updatedAt;

    return {
      id: courseId,
      title: typeof course.title === "string" ? course.title : "Untitled course",
      description: typeof course.description === "string" ? course.description : "",
      category: typeof course.category === "string" ? course.category : "",
      ...(typeof course.instructorName === "string" ? { instructorName: course.instructorName } : {}),
      ...(typeof course.thumbnailUrl === "string" ? { thumbnailUrl: course.thumbnailUrl } : {}),
      totalLessons,
      completedLessons: Math.min(completedLessons, totalLessons),
      completionPercent: totalLessons ? Math.round((Math.min(completedLessons, totalLessons) / totalLessons) * 100) : 0,
      ...(latestLessonId ? { lastLessonId: latestLessonId } : {}),
      ...(typeof latestLesson?.title === "string" ? { lastLessonTitle: latestLesson.title } : {}),
      ...(typeof latestProgress?.positionSeconds === "number" ? { lastPositionSeconds: latestProgress.positionSeconds } : {}),
      ...(updatedAt instanceof Timestamp ? { lastUpdatedAt: updatedAt.toDate().toISOString() } : {}),
    } satisfies MyLearningCourse;
  }));

  return learning.filter((course): course is MyLearningCourse => course !== null)
    .sort((a, b) => (b.lastUpdatedAt ?? "").localeCompare(a.lastUpdatedAt ?? ""));
});
