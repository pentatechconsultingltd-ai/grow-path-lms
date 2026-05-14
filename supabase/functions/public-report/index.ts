// Required env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// Public endpoint — resolves a 7-day share token to signed download URLs + summary.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  if (!token) return json({ error: "token required" }, 400);

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: "Missing env" }, 500);

  const admin = createClient(SUPABASE_URL, SERVICE_KEY);
  const { data: share } = await admin
    .from("report_shares")
    .select("report_run_id, tenant_id, expires_at")
    .eq("token", token)
    .maybeSingle();

  if (!share) return json({ error: "Invalid link" }, 404);
  if (new Date(share.expires_at).getTime() < Date.now()) return json({ error: "Link expired" }, 410);

  const { data: run } = await admin
    .from("report_runs")
    .select("type, summary, csv_path, pdf_path, created_at, status")
    .eq("id", share.report_run_id)
    .maybeSingle();
  if (!run || run.status !== "ready") return json({ error: "Report unavailable" }, 404);

  const { data: tenant } = await admin
    .from("tenants")
    .select("name, brand_color, logo_url")
    .eq("id", share.tenant_id)
    .maybeSingle();

  const [csv, pdf] = await Promise.all([
    run.csv_path ? admin.storage.from("tenant-assets").createSignedUrl(run.csv_path, 3600) : Promise.resolve({ data: null }),
    run.pdf_path ? admin.storage.from("tenant-assets").createSignedUrl(run.pdf_path, 3600) : Promise.resolve({ data: null }),
  ]);

  return json({
    type: run.type,
    summary: run.summary,
    created_at: run.created_at,
    expires_at: share.expires_at,
    tenant,
    csv_url: csv.data?.signedUrl ?? null,
    pdf_url: pdf.data?.signedUrl ?? null,
  });
});
