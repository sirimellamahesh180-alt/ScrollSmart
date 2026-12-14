import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { examSubmissionSchema } from "@scrollsmart/validation";
import { randomBytes } from "node:crypto";

const db = getFirestore();

export const startExam = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const examId = typeof request.data?.examId === "string" ? request.data.examId : "";
  if (!examId) throw new HttpsError("invalid-argument", "Exam ID is required.");
  const exam = await db.collection("quizzes").doc(examId).get();
  if (!exam.exists) throw new HttpsError("not-found", "Exam not found.");
  const examData = exam.data()!;
  const enrollment = await db.collection("enrollments").doc(`${request.auth.uid}_${examData.courseId}`).get();
  if (!enrollment.exists || enrollment.data()?.status !== "active") {
    throw new HttpsError("permission-denied", "Enroll in the course before starting this exam.");
  }
  const prior = await db.collection("examAttempts").where("uid", "==", request.auth.uid).where("examId", "==", examId).get();
  if (prior.size >= (examData.maxAttempts ?? 1)) throw new HttpsError("resource-exhausted", "Attempt limit reached.");
  const attemptRef = db.collection("examAttempts").doc();
  await attemptRef.set({
    uid: request.auth.uid,
    examId,
    courseId: examData.courseId,
    status: "in_progress",
    answers: {},
    score: 0,
    maxScore: 0,
    startedAt: FieldValue.serverTimestamp(),
    attemptNumber: prior.size + 1,
  });
  const questions = await db.collection("questions").where("examId", "==", examId).get();
  return {
    attemptId: attemptRef.id,
    durationSeconds: examData.durationSeconds ?? 3600,
    questions: questions.docs.map((doc) => {
      const data = doc.data();
      return { id: doc.id, prompt: data.prompt, options: data.options, points: data.points };
    }),
  };
});

export const submitExam = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const parsed = examSubmissionSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid exam submission.");
  const attemptRef = db.collection("examAttempts").doc(parsed.data.attemptId);
  const attempt = await attemptRef.get();
  if (!attempt.exists || attempt.data()?.uid !== request.auth.uid) throw new HttpsError("permission-denied", "Exam attempt not found.");
  if (attempt.data()?.status !== "in_progress") throw new HttpsError("failed-precondition", "Exam attempt already submitted.");
  const examId = parsed.data.examId;
  const questions = await db.collection("questions").where("examId", "==", examId).get();
  let score = 0;
  let maxScore = 0;
  for (const doc of questions.docs) {
    const question = doc.data();
    const points = typeof question.points === "number" ? question.points : 1;
    maxScore += points;
    if (parsed.data.answers[doc.id] === question.correctOptionIndex) score += points;
  }
  await attemptRef.update({
    answers: parsed.data.answers,
    score,
    maxScore,
    status: "scored",
    submittedAt: FieldValue.serverTimestamp(),
  });
  const exam = await db.collection("quizzes").doc(examId).get();
  const passPercent = exam.data()?.passPercent ?? 60;
  const pass = maxScore > 0 && (score / maxScore) * 100 >= passPercent;
  return { attemptId: parsed.data.attemptId, score, maxScore, pass };
});

export const issueCertificate = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const courseId = typeof request.data?.courseId === "string" ? request.data.courseId : "";
  if (!courseId) throw new HttpsError("invalid-argument", "Course ID is required.");
  const lessons = await db.collection("lessons").where("courseId", "==", courseId).get();
  if (lessons.empty) throw new HttpsError("failed-precondition", "The course has no lessons.");
  let allComplete = true;
  for (const lesson of lessons.docs) {
    const progress = await db.collection("learningProgress").doc(`${request.auth.uid}_${lesson.id}`).get();
    if (!progress.exists || progress.data()?.completed !== true) allComplete = false;
  }
  if (!allComplete) throw new HttpsError("failed-precondition", "Complete every lesson before requesting a certificate.");
  const exams = await db.collection("quizzes").where("courseId", "==", courseId).get();
  let passed = true;
  for (const exam of exams.docs) {
    const attempts = await db.collection("examAttempts")
      .where("uid", "==", request.auth.uid).where("examId", "==", exam.id).where("status", "==", "scored").get();
    passed = passed && attempts.docs.some((attempt) => {
      const data = attempt.data();
      return data.maxScore > 0 && data.score / data.maxScore * 100 >= (exam.data().passPercent ?? 60);
    });
  }
  if (!passed) throw new HttpsError("failed-precondition", "Pass the required examinations before requesting a certificate.");
  const verificationCode = randomBytes(12).toString("hex").toUpperCase();
  const certificateRef = db.collection("certificates").doc();
  await certificateRef.set({
    uid: request.auth.uid,
    courseId,
    verificationCode,
    issuedAt: Timestamp.now(),
  });
  return { certificateId: certificateRef.id, verificationCode };
});
