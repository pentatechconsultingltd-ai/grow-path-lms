// Required env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

function nextRunFor(freq: "weekly" | "monthly", from = new Date()): string {
  const d = new Date(from);
  if (freq === "weekly") d.setDate(d.getDate() + 7);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
  if (!SUPABASE_URL || !SERVICE_KEY || !ANON_KEY) return json({ error: "Missing env" }, 500);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);
  const userClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } });
  const { data: claims } = await userClient.auth.getClaims(authHeader.replace("Bearer ", ""));
  if (!claims?.claims) return json({ error: "Unauthorized" }, 401);
  const userId = claims.claims.sub as string;

  const admin = createClient(SUPABASE_URL, SERVICE_KEY);
  const body = await req.json().catch(() => ({}));
  const { action } = body as { action: "create" | "list" | "delete" | "toggle" };

  if (action === "list") {
    const { tenant_id } = body;
    const { data, error } = await admin
      .from("report_schedules")
      .select("*")
      .eq("tenant_id", tenant_id)
      .order("created_at", { ascending: false });
    if (error) return json({ error: error.message }, 500);
    return json({ schedules: data });
  }

  if (action === "create") {
    const { tenant_id, type, frequency, recipients, filters = {} } = body;
    if (!tenant_id || !type || !frequency || !Array.isArray(recipients)) return json({ error: "Invalid body" }, 400);
    if (recipients.length === 0 || recipients.length > 5) return json({ error: "1-5 recipients required" }, 400);

    const [{ data: isTenantAdmin }, { data: isSuper }] = await Promise.all([
      admin.rpc("is_tenant_admin", { _user_id: userId, _tenant_id: tenant_id }),
      admin.rpc("has_role", { _user_id: userId, _role: "admin" }),
    ]);
    if (!isTenantAdmin && !isSuper) return json({ error: "Forbidden" }, 403);

    const { data, error } = await admin
      .from("report_schedules")
      .insert({
        tenant_id, type, frequency, recipients, filters,
        next_run_at: nextRunFor(frequency), created_by: userId,
      })
      .select()
      .single();
    if (error) return json({ error: error.message }, 500);
    return json({ schedule: data });
  }

  if (action === "delete") {
    const { id } = body;
    const { error } = await admin.from("report_schedules").delete().eq("id", id);
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  if (action === "toggle") {
    const { id, active } = body;
    const { error } = await admin.from("report_schedules").update({ active }).eq("id", id);
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  return json({ error: "Unknown action" }, 400);
});
