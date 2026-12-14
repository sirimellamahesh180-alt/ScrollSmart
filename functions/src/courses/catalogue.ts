import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { courseSchema, lessonSchema } from "@scrollsmart/validation";
import { requireAdminPermission } from "../admin/access.js";

const db = getFirestore();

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
