import { httpsCallable } from "firebase/functions";
import type { Course } from "@scrollsmart/shared-types";
import { getFirebaseServices } from "../../firebase";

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

export async function listCourses(category?: string): Promise<Course[]> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");
  const list = httpsCallable<{ category?: string }, Array<Course>>(services.functions, "listCourses");
  const result = await list({ category });
  return result.data;
}

export async function getMyLearning(): Promise<MyLearningCourse[]> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");
  const getLearning = httpsCallable<void, MyLearningCourse[]>(services.functions, "getMyLearning");
  return (await getLearning()).data;
}

export async function getCourseDetails(courseId: string): Promise<CourseDetails> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");
  const getDetails = httpsCallable<{ courseId: string }, CourseDetails>(services.functions, "getCourseDetails");
  return (await getDetails({ courseId })).data;
}

export async function enrollInCourse(courseId: string): Promise<{ courseId: string; status: string; source: string }> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");
  const enroll = httpsCallable<{ courseId: string }, { courseId: string; status: string; source: string }>(services.functions, "enrollInCourse");
  return (await enroll({ courseId })).data;
}
