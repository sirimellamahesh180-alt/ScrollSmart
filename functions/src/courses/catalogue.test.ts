import { describe, expect, it } from "vitest";
import { hasLessonAccess } from "./access.js";

describe("course lesson entitlement", () => {
  it("allows free previews without enrollment", () => {
    expect(hasLessonAccess(true, false)).toBe(true);
  });

  it("allows enrolled students to access paid lessons", () => {
    expect(hasLessonAccess(false, true)).toBe(true);
  });

  it("blocks paid lessons from unenrolled students", () => {
    expect(hasLessonAccess(false, false)).toBe(false);
  });
});
