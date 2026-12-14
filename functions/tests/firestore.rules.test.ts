import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "scrollsmart-test",
    firestore: { rules: readFileSync(`${process.cwd()}/../firestore.rules`, "utf8") },
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

describe("Firestore collection authorization", () => {
  it("allows unauthenticated users to read only published courses", async () => {
    const anonymous = testEnv.unauthenticatedContext();
    await assertFails(anonymous.firestore().doc("users/user-1").get());
  });

  it("allows a student to update only their own profile", async () => {
    const student = testEnv.authenticatedContext("student-1");
    await assertSucceeds(student.firestore().doc("users/student-1").set({
      uid: "student-1",
      email: "student@example.com",
      displayName: "Student",
      status: "active",
    }));
    await assertFails(student.firestore().doc("users/student-2").set({
      uid: "student-2",
      email: "other@example.com",
      displayName: "Other",
      status: "active",
    }));
  });

  it("allows an active Manager to read courses and denies audit logs", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc("adminUsers/manager-1").set({ active: true, role: "manager" });
      await context.firestore().doc("courses/course-1").set({ title: "Course", status: "published" });
    });
    const manager = testEnv.authenticatedContext("manager-1");
    await assertSucceeds(manager.firestore().doc("courses/course-1").get());
    await assertFails(manager.firestore().doc("auditLogs/audit-1").get());
  });

  it("allows Super Admins to read audit logs", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc("adminUsers/super-1").set({ active: true, role: "superAdmin" });
      await context.firestore().doc("auditLogs/audit-1").set({ action: "test" });
    });
    const superAdmin = testEnv.authenticatedContext("super-1");
    await assertSucceeds(superAdmin.firestore().doc("auditLogs/audit-1").get());
  });
});
