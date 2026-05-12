import { supabase } from "@/integrations/supabase/client";

/** Fire-and-forget activity logging tied to a tenant. */
export async function logTenantActivity(
  tenantId: string | null | undefined,
  action: string,
  opts?: { targetType?: string; targetId?: string; metadata?: Record<string, unknown> }
) {
  if (!tenantId) return;
  try {
    await supabase.rpc("log_tenant_activity", {
      _tenant_id: tenantId,
      _action: action,
      _target_type: opts?.targetType ?? null,
      _target_id: opts?.targetId ?? null,
      _metadata: (opts?.metadata ?? {}) as never,
    } as never);
  } catch {
    // non-fatal
  }
}
