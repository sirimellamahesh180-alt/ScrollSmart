import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { aiTutorSchema } from "@scrollsmart/validation";

const db = getFirestore();
const geminiApiKey = defineSecret("GEMINI_API_KEY");

export const askAiTutor = onCall({ enforceAppCheck: true, secrets: [geminiApiKey] }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const parsed = aiTutorSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid tutor request.");
  const usageRef = db.collection("aiTutorUsage").doc(request.auth.uid);
  const usage = await usageRef.get();
  const now = Date.now();
  const usageData = usage.data();
  const windowEndsAt = usageData?.windowEndsAt?.toMillis?.() ?? 0;
  const count = windowEndsAt > now ? usageData?.count ?? 0 : 0;
  if (count >= 20) throw new HttpsError("resource-exhausted", "AI tutor usage limit reached. Try again later.");
  await usageRef.set({
    count: count + 1,
    windowEndsAt: Timestamp.fromMillis(count ? windowEndsAt : now + 60 * 60 * 1000),
  }, { merge: true });
  let context = "";
  if (parsed.data.lessonId) {
    const lesson = await db.collection("lessons").doc(parsed.data.lessonId).get();
    if (lesson.exists) context += `Lesson: ${lesson.data()?.title ?? ""}\n`;
  }
  if (parsed.data.courseId) {
    const course = await db.collection("courses").doc(parsed.data.courseId).get();
    if (course.exists) context += `Course: ${course.data()?.title ?? ""}\n`;
  }
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiApiKey.value())}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: "You are the ScrollSmart AI tutor. Be accurate, educational, and concise. Do not provide medical, legal, or financial advice." }] },
      contents: [{ role: "user", parts: [{ text: `${context}\nStudent question: ${parsed.data.message}` }] }],
    }),
  });
  if (!response.ok) throw new HttpsError("unavailable", "The AI tutor is unavailable.");
  const json = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const answer = json.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("\n").trim();
  if (!answer) throw new HttpsError("unavailable", "The AI tutor did not return an answer.");
  const conversationRef = db.collection("aiTutorConversations").doc();
  await conversationRef.set({
    uid: request.auth.uid,
    courseId: parsed.data.courseId ?? null,
    lessonId: parsed.data.lessonId ?? null,
    question: parsed.data.message,
    answer,
    createdAt: FieldValue.serverTimestamp(),
  });
  return { answer, conversationId: conversationRef.id };
});
