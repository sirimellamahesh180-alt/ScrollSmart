import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { courseSchema, lessonSchema } from "@scrollsmart/validation";
import { requireAdminPermission } from "../admin/access.js";
import { hasLessonAccess } from "./access.js";

const db = getFirestore();

export interface CourseLessonAccess {
  id: string;
  moduleId: string;
  title: string;
  order: number;
  durationSeconds: number;
  isFreePreview: boolean;
  canAccess: boolean;
}

export interface CourseDetails {
  id: string;
  title: string;
  description: string;
  category: string;
  priceInPaise: number;
  isPaid: boolean;
  instructorName?: string;
  thumbnailUrl?: string;
  isEnrolled: boolean;
  modules: Array<{ id: string; title: string; order: number; lessons: CourseLessonAccess[] }>;
}

export const listCourses = onCall({ enforceAppCheck: true }, async (request) => {
  let query = db.collection("courses").where("status", "==", "published");
  if (typeof request.data?.category === "string" && request.data.category.trim()) {
    query = query.where("category", "==", request.data.category.trim());
  }
  const snapshot = await query.limit(100).get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
});

export const upsertCourse = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "manage_courses");
  const parsed = courseSchema.safeParse(request.data?.course);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid course details.");
  const courseId = typeof request.data?.courseId === "string" ? request.data.courseId : db.collection("courses").doc().id;
  await db.collection("courses").doc(courseId).set({
    ...parsed.data,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  return { id: courseId };
});

export const upsertLesson = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "manage_courses");
  const parsed = lessonSchema.safeParse(request.data?.lesson);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid lesson details.");
  const lessonId = typeof request.data?.lessonId === "string" ? request.data.lessonId : db.collection("lessons").doc().id;
  await db.collection("lessons").doc(lessonId).set({
    ...parsed.data,
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  return { id: lessonId };
});

export const getCourseDetails = onCall({ enforceAppCheck: true }, async (request) => {
  const courseId = typeof request.data?.courseId === "string" ? request.data.courseId.trim() : "";
  if (!courseId) throw new HttpsError("invalid-argument", "Course ID is required.");

  const courseSnapshot = await db.collection("courses").doc(courseId).get();
  if (!courseSnapshot.exists || courseSnapshot.data()?.status !== "published") {
    throw new HttpsError("not-found", "Course not found.");
  }
  const course = courseSnapshot.data()!;

  let isEnrolled = false;
  if (request.auth?.uid) {
    const enrollment = await db.collection("enrollments").doc(`${request.auth.uid}_${courseId}`).get();
    isEnrolled = enrollment.exists && enrollment.data()?.status === "active";
  }

  const [modulesSnapshot, lessonsSnapshot] = await Promise.all([
    db.collection("courseModules").where("courseId", "==", courseId).orderBy("order", "asc").get(),
    db.collection("lessons").where("courseId", "==", courseId).orderBy("order", "asc").get(),
  ]);

  const modules = modulesSnapshot.docs.map((moduleDoc) => {
    const module = moduleDoc.data();
    return {
      id: moduleDoc.id,
      title: typeof module.title === "string" ? module.title : "Untitled chapter",
      order: typeof module.order === "number" ? module.order : 0,
      lessons: [] as CourseLessonAccess[],
    };
  }).sort((a, b) => a.order - b.order);

  for (const lessonDoc of lessonsSnapshot.docs) {
    const lesson = lessonDoc.data();
    if (lesson.status === "unpublished") continue;
    const moduleIndex = modules.findIndex((module) => module.id === lesson.moduleId);
    if (moduleIndex < 0) continue;
    const isFreePreview = lesson.isFreePreview === true;
    modules[moduleIndex].lessons.push({
      id: lessonDoc.id,
      moduleId: typeof lesson.moduleId === "string" ? lesson.moduleId : "",
      title: typeof lesson.title === "string" ? lesson.title : "Untitled lesson",
      order: typeof lesson.order === "number" ? lesson.order : 0,
      durationSeconds: typeof lesson.durationSeconds === "number" ? lesson.durationSeconds : 0,
      isFreePreview,
      canAccess: hasLessonAccess(isFreePreview, isEnrolled),
    });
  }

  return {
    id: courseId,
    title: typeof course.title === "string" ? course.title : "Untitled course",
    description: typeof course.description === "string" ? course.description : "",
    category: typeof course.category === "string" ? course.category : "",
    priceInPaise: typeof course.priceInPaise === "number" ? course.priceInPaise : 0,
    isPaid: course.isPaid === true,
    ...(typeof course.instructorName === "string" ? { instructorName: course.instructorName } : {}),
    ...(typeof course.thumbnailUrl === "string" ? { thumbnailUrl: course.thumbnailUrl } : {}),
    isEnrolled,
    modules,
  } satisfies CourseDetails;
});
