import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { supportTicketSchema } from "@scrollsmart/validation";
import { requireAdminPermission } from "../admin/access.js";

const db = getFirestore();

export const createSupportTicket = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const parsed = supportTicketSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid support ticket.");
  const ref = db.collection("supportTickets").doc();
  await ref.set({
    uid: request.auth.uid,
    ...parsed.data,
    status: "open",
    createdAt: Timestamp.now(),
  });
  return { id: ref.id, status: "open" };
});

export const replySupportTicket = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "manage_support");
  const ticketId = typeof request.data?.ticketId === "string" ? request.data.ticketId : "";
  const message = typeof request.data?.message === "string" ? request.data.message.trim() : "";
  if (!ticketId || message.length < 2 || message.length > 5000) throw new HttpsError("invalid-argument", "Invalid ticket reply.");
  await db.collection("supportTickets").doc(ticketId).update({
    reply: message,
    repliedByUid: request.auth.uid,
    status: "in_progress",
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { ok: true };
});
