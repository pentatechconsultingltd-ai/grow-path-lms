import { describe, it, expect } from "vitest";
import { roleLabel } from "./roleLabel";

describe("roleLabel", () => {
  it("maps tenant_admin to Admin", () => {
    expect(roleLabel("tenant_admin")).toBe("Admin");
  });

  it("maps super_admin and admin to Super admin", () => {
    expect(roleLabel("super_admin")).toBe("Super admin");
    expect(roleLabel("admin")).toBe("Super admin");
  });

  it("maps instructor and trainer to Trainer", () => {
    expect(roleLabel("instructor")).toBe("Trainer");
    expect(roleLabel("trainer")).toBe("Trainer");
  });

  it("maps student and trainee to Trainee", () => {
    expect(roleLabel("student")).toBe("Trainee");
    expect(roleLabel("trainee")).toBe("Trainee");
  });

  it("never leaks raw enum strings: underscores become spaces", () => {
    expect(roleLabel("some_custom_role")).toBe("some custom role");
  });

  it("returns a blank space for null / undefined", () => {
    expect(roleLabel(null)).toBe(" ");
    expect(roleLabel(undefined)).toBe(" ");
  });
});
