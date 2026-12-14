import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { communityPostSchema } from "@scrollsmart/validation";
import { requireAdminPermission } from "../admin/access.js";

const db = getFirestore();

export const createCommunityPost = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const parsed = communityPostSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid community post.");
  const ref = db.collection("communityPosts").doc();
  await ref.set({
    uid: request.auth.uid,
    ...parsed.data,
    status: "active",
    createdAt: Timestamp.now(),
  });
  return { id: ref.id };
});

export const moderateCommunityPost = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "moderate_community");
  const postId = typeof request.data?.postId === "string" ? request.data.postId : "";
  const status = request.data?.status;
  if (!postId || !["active", "hidden", "removed"].includes(status)) throw new HttpsError("invalid-argument", "Invalid moderation action.");
  await db.collection("communityPosts").doc(postId).update({ status, moderatedByUid: request.auth.uid });
  return { id: postId, status };
});
