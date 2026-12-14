import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { bankChangeSchema } from "@scrollsmart/validation";
import { requireAdminPermission } from "../admin/access.js";

const db = getFirestore();

export const initiateSettlementBankChange = onCall({ enforceAppCheck: true }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  await requireAdminPermission(request.auth.uid, "change_settlement_bank_details");
  const parsed = bankChangeSchema.safeParse(request.data);
  if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid bank details.");
  const oldSnapshot = await db.collection("settlementChangeRequests").orderBy("createdAt", "desc").limit(1).get();
  const old = oldSnapshot.empty ? null : oldSnapshot.docs[0].data();
  const requestRef = db.collection("settlementChangeRequests").doc();
  await requestRef.set({
    initiatedByUid: request.auth.uid,
    providerVerificationStatus: "manual_console_required",
    operationStatus: "pending_confirmation",
    oldBankDetailsMasked: old ? {
      bankName: old.newBankDetailsMasked?.bankName ?? "Not recorded",
      accountLast4: old.newBankDetailsMasked?.accountLast4 ?? "****",
      ifsc: old.newBankDetailsMasked?.ifsc ?? "****",
    } : { bankName: "Not recorded", accountLast4: "****", ifsc: "****" },
    newBankDetailsMasked: {
      bankName: parsed.data.bankName,
      accountLast4: parsed.data.accountNumber.slice(-4),
      ifsc: parsed.data.ifsc.toUpperCase(),
    },
    createdAt: Timestamp.now(),
  });
  const auditRef = db.collection("auditLogs").doc();
  await auditRef.set({
    actorUid: request.auth.uid,
    action: "settlement.bank_change.initiated",
    resourceType: "settlementChangeRequests",
    resourceId: requestRef.id,
    metadata: {
      providerVerificationStatus: "manual_console_required",
      operationStatus: "pending_confirmation",
      auditEventId: auditRef.id,
    },
    createdAt: Timestamp.now(),
  });
  const superAdmins = await db.collection("adminUsers").where("active", "==", true).where("role", "==", "superAdmin").get();
  const timestamp = new Date().toISOString();
  await Promise.all(superAdmins.docs.map(async (admin) => {
    await db.collection("notifications").doc().set({
      uid: admin.id,
      title: "Settlement bank change requested",
      body: `Manager ${request.auth!.uid} initiated a bank change at ${timestamp}. Provider verification: manual console required. No success is implied.`,
      type: "settlement_change",
      resourceId: requestRef.id,
      read: false,
      createdAt: Timestamp.now(),
    });
  }));
  try {
    const tokens = await db.collection("deviceTokens").where("uid", "in", superAdmins.docs.map((doc) => doc.id)).get();
    if (!tokens.empty) {
      await getMessaging().sendEachForMulticast({
        tokens: tokens.docs.map((doc) => doc.data().token).filter((token): token is string => typeof token === "string"),
        notification: {
          title: "Settlement bank change requested",
          body: "A bank change requires merchant-console confirmation. Open the audit record for details.",
        },
      });
    }
  } catch {
    // FCM delivery is best-effort; the in-app notification and audit record remain authoritative.
  }
  return {
    requestId: requestRef.id,
    auditEventId: auditRef.id,
    providerVerificationStatus: "manual_console_required",
    operationStatus: "pending_confirmation",
  };
});
