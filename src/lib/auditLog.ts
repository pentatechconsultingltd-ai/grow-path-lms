import { supabase } from "@/integrations/supabase/client";

export type AuditAction =
  | "user.created"
  | "user.deleted"
  | "user.role_changed"
  | "user.merged"
  | "course.published"
  | "course.unpublished"
  | "tenant.created"
  | "tenant.suspended"
  | "tenant.unsuspended"
  | "plan.changed"
  | "payment.recorded"
  | "instructor_application.approved"
  | "instructor_application.rejected"
  | "announcement.sent";

/** Fire-and-forget platform audit logging. */
export async function logAudit(
  action: AuditAction | string,
  opts?: {
    targetType?: string;
    targetId?: string | null;
    targetLabel?: string | null;
    tenantId?: string | null;
    metadata?: Record<string, unknown>;
  }
) {
  try {
    await supabase.rpc("log_audit", {
      _action: action,
      _target_type: opts?.targetType ?? null,
      _target_id: opts?.targetId ?? null,
      _target_label: opts?.targetLabel ?? null,
      _tenant_id: opts?.tenantId ?? null,
      _metadata: (opts?.metadata ?? {}) as never,
    } as never);
  } catch {
    // non-fatal
  }
}
