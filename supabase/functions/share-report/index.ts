// Required env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

function genToken(): string {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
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
  const { report_run_id } = await req.json().catch(() => ({}));
  if (!report_run_id) return json({ error: "report_run_id required" }, 400);

  const { data: run } = await admin.from("report_runs").select("id, tenant_id").eq("id", report_run_id).maybeSingle();
  if (!run) return json({ error: "Not found" }, 404);

  const [{ data: isTenantAdmin }, { data: isSuper }] = await Promise.all([
    admin.rpc("is_tenant_admin", { _user_id: userId, _tenant_id: run.tenant_id }),
    admin.rpc("has_role", { _user_id: userId, _role: "admin" }),
  ]);
  if (!isTenantAdmin && !isSuper) return json({ error: "Forbidden" }, 403);

  const token = genToken();
  const { data: share, error } = await admin
    .from("report_shares")
    .insert({ report_run_id, tenant_id: run.tenant_id, token, created_by: userId })
    .select("token, expires_at")
    .single();
  if (error) return json({ error: error.message }, 500);

  return json({ token: share.token, expires_at: share.expires_at });
});
