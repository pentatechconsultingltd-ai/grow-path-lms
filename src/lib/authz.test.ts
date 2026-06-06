import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mapSupabaseError, withOwner, type AuthContext } from "./authz";

const ctx: AuthContext = { userId: "user-123", role: "instructor", isAdmin: false };

describe("mapSupabaseError", () => {
  beforeEach(() => {
    // The function logs the raw error; silence it for clean test output.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps RLS violations to a permission message", () => {
    expect(mapSupabaseError({ code: "42501" })).toMatch(/don't have permission/i);
    expect(mapSupabaseError({ message: "violates row-level security policy" })).toMatch(
      /don't have permission/i,
    );
  });

  it("maps NOT NULL (23502) to a missing-ownership message", () => {
    expect(mapSupabaseError({ code: "23502" })).toMatch(/ownership information is missing/i);
  });

  it("maps unique-constraint (23505) to already-exists", () => {
    expect(mapSupabaseError({ code: "23505" })).toBe("This record already exists.");
  });

  it("maps foreign-key (23503) to referenced-record message", () => {
    expect(mapSupabaseError({ code: "23503" })).toMatch(/referenced record/i);
  });

  it("maps JWT / auth issues to a session-expired message", () => {
    expect(mapSupabaseError({ message: "JWT expired" })).toMatch(/session has expired/i);
  });

  it("falls back to a generic message when error is null", () => {
    expect(mapSupabaseError(null, "save the course")).toBe(
      "Could not save the course. Please try again.",
    );
  });

  it("passes through an unknown error's own message", () => {
    expect(mapSupabaseError({ message: "Something odd happened" })).toBe(
      "Something odd happened",
    );
  });
});

describe("withOwner", () => {
  it("stamps the owner field when missing", () => {
    expect(withOwner({ title: "x" }, "instructor_id", ctx)).toEqual({
      title: "x",
      instructor_id: "user-123",
    });
  });

  it("stamps the owner field when blank or null", () => {
    expect(withOwner({ user_id: "" }, "user_id", ctx).user_id).toBe("user-123");
    expect(withOwner({ user_id: null }, "user_id", ctx).user_id).toBe("user-123");
  });

  it("never overwrites a deliberately supplied owner", () => {
    expect(withOwner({ user_id: "admin-set" }, "user_id", ctx).user_id).toBe("admin-set");
  });
});
