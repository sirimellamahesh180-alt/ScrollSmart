import { describe, expect, it } from "vitest";
import { canRemoveSuperAdmin, hasAdminPermission } from "./authorization.js";

describe("admin permission boundaries", () => {
  it("allows Managers to request settlement bank changes but not approve refunds", () => {
    expect(hasAdminPermission("manager", "change_settlement_bank_details")).toBe(true);
    expect(hasAdminPermission("manager", "submit_refund_request")).toBe(true);
    expect(hasAdminPermission("manager", "approve_refund")).toBe(false);
    expect(hasAdminPermission("manager", "manage_admins")).toBe(false);
    expect(hasAdminPermission("manager", "manage_security")).toBe(false);
  });

  it("grants Super Admin the elevated operational permissions", () => {
    expect(hasAdminPermission("superAdmin", "approve_refund")).toBe(true);
    expect(hasAdminPermission("superAdmin", "manage_admins")).toBe(true);
    expect(hasAdminPermission("superAdmin", "view_audit_logs")).toBe(true);
  });

  it("preserves the last active Super Admin", () => {
    expect(canRemoveSuperAdmin(0)).toBe(false);
    expect(canRemoveSuperAdmin(1)).toBe(false);
    expect(canRemoveSuperAdmin(2)).toBe(true);
  });
});
