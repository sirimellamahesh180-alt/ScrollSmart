import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";

const db = getFirestore();

export const verifyCertificate = onCall({ enforceAppCheck: true }, async (request) => {
  const verificationCode = typeof request.data?.verificationCode === "string"
    ? request.data.verificationCode.trim().toUpperCase()
    : "";
  if (!/^[A-F0-9]{24}$/.test(verificationCode)) {
    throw new HttpsError("invalid-argument", "Invalid certificate verification code.");
  }
  const snapshot = await db.collection("certificates").where("verificationCode", "==", verificationCode).limit(1).get();
  if (snapshot.empty) throw new HttpsError("not-found", "Certificate not found.");
  const certificate = snapshot.docs[0].data();
  const course = await db.collection("courses").doc(certificate.courseId).get();
  return {
    valid: true,
    certificateId: snapshot.docs[0].id,
    courseTitle: course.data()?.title ?? "ScrollSmart course",
    issuedAt: certificate.issuedAt,
  };
});
