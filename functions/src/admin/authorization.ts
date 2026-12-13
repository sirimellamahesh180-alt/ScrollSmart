import type { AdminRole } from "@scrollsmart/shared-types";

export type AdminPermission =
  | "view_dashboard"
  | "manage_students"
  | "manage_courses"
  | "manage_assessments"
  | "manage_support"
  | "moderate_community"
  | "manage_notifications"
  | "view_payments"
  | "change_settlement_bank_details"
  | "submit_refund_request"
  | "approve_refund"
  | "manage_pricing"
  | "manage_admins"
  | "manage_security"
  | "view_audit_logs"
  | "perform_destructive_operations";

const permissions: Record<AdminRole, ReadonlySet<AdminPermission>> = {
  manager: new Set([
    "view_dashboard",
    "manage_students",
    "manage_courses",
    "manage_assessments",
    "manage_support",
    "moderate_community",
    "manage_notifications",
    "view_payments",
    "change_settlement_bank_details",
    "submit_refund_request",
  ]),
  superAdmin: new Set([
    "view_dashboard",
    "manage_students",
    "manage_courses",
    "manage_assessments",
    "manage_support",
    "moderate_community",
    "manage_notifications",
    "view_payments",
    "change_settlement_bank_details",
    "submit_refund_request",
    "approve_refund",
    "manage_pricing",
    "manage_admins",
    "manage_security",
    "view_audit_logs",
    "perform_destructive_operations",
  ]),
};

export function hasAdminPermission(role: AdminRole, permission: AdminPermission): boolean {
  return permissions[role].has(permission);
}

export function canRemoveSuperAdmin(activeSuperAdminCount: number): boolean {
  return activeSuperAdminCount > 1;
}
