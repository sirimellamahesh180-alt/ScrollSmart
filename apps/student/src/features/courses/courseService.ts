import { httpsCallable } from "firebase/functions";
import type { Course } from "@scrollsmart/shared-types";
import { getFirebaseServices } from "../../firebase";

export async function listCourses(category?: string): Promise<Course[]> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");
  const list = httpsCallable<{ category?: string }, Array<Course>>(services.functions, "listCourses");
  const result = await list({ category });
  return result.data;
}

export async function enrollInCourse(courseId: string): Promise<{ courseId: string; status: string; source: string }> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");
  const enroll = httpsCallable<{ courseId: string }, { courseId: string; status: string; source: string }>(services.functions, "enrollInCourse");
  return (await enroll({ courseId })).data;
}
