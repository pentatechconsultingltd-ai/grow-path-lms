/**
 * Authorization & error-mapping helpers.
 *
 * Goals:
 *  - Fail fast when there is no authenticated session.
 *  - Translate Supabase / PostgREST RLS errors into user-friendly messages,
 *    while preserving the raw error in the console for debugging.
 *  - Provide a single helper to stamp ownership fields (e.g. `instructor_id`,
 *    `created_by`, `user_id`) onto insert payloads so we never send a NULL
 *    that would trip an RLS WITH CHECK clause.
 */

import { supabase } from "@/integrations/supabase/client";

export type UserRole = "student" | "instructor" | "admin";

export interface AuthContext {
  userId: string;
  role: UserRole | null;
  isAdmin: boolean;
}

/**
 * Resolve the current auth context. Throws a typed error when no session
 * exists so callers can render a clear "please sign in" toast instead of
 * letting an opaque RLS violation surface.
 */
export async function requireAuth(): Promise<AuthContext> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    const err = new Error("You must be signed in to perform this action.");
    (err as any).code = "NO_SESSION";
    throw err;
  }
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", session.user.id)
    .maybeSingle();
  const role = (roleRow?.role as UserRole | undefined) ?? null;
  return { userId: session.user.id, role, isAdmin: role === "admin" };
}

/**
 * Stamp ownership fields onto an insert payload. Pass the field name your
 * table uses (`instructor_id`, `user_id`, `created_by`, …). Existing values
 * win — we never overwrite a deliberate admin-supplied owner.
 */
export function withOwner<T extends Record<string, unknown>>(
  payload: T,
  ownerField: string,
  ctx: AuthContext,
): T {
  if (payload[ownerField] == null || payload[ownerField] === "") {
    return { ...payload, [ownerField]: ctx.userId } as T;
  }
  return payload;
}

/**
 * Map a Supabase / Postgres error to a friendly, actionable message.
 * Always logs the raw error so devs can see policy hints in the console.
 */
export function mapSupabaseError(error: unknown, action = "perform this action"): string {
  // eslint-disable-next-line no-console
  console.error("[supabase error]", error);

  const e = error as { message?: string; code?: string; details?: string; hint?: string } | null;
  if (!e) return `Could not ${action}. Please try again.`;

  const msg = (e.message || "").toLowerCase();
  const code = e.code || "";

  // RLS violation — most common admin-dashboard pain point.
  if (
    code === "42501" ||
    msg.includes("row-level security") ||
    msg.includes("row level security") ||
    msg.includes("violates row-level security policy")
  ) {
    return "You don't have permission to perform this action. Contact an admin or check your role configuration.";
  }

  // NOT NULL on an ownership column — usually means we forgot to stamp it.
  if (code === "23502" || msg.includes("null value in column")) {
    return "Required ownership information is missing. Please refresh and try again.";
  }

  // Unique constraint.
  if (code === "23505" || msg.includes("duplicate key")) {
    return "This record already exists.";
  }

  // Foreign key.
  if (code === "23503" || msg.includes("foreign key")) {
    return "Referenced record was not found or has been removed.";
  }

  // No session / JWT problems.
  if (msg.includes("jwt") || msg.includes("not authenticated") || (e as any).code === "NO_SESSION") {
    return "Your session has expired. Please sign in again.";
  }

  return e.message || `Could not ${action}.`;
}

/**
 * Convenience wrapper: runs an async operation, returns a `{ data, error }`
 * tuple where `error` (when present) is already a friendly message string.
 */
export async function safeRun<T>(
  op: () => Promise<{ data: T | null; error: unknown }>,
  action?: string,
): Promise<{ data: T | null; error: string | null }> {
  try {
    const { data, error } = await op();
    if (error) return { data: null, error: mapSupabaseError(error, action) };
    return { data, error: null };
  } catch (err) {
    return { data: null, error: mapSupabaseError(err, action) };
  }
}
