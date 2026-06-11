// One-shot migration: copy thumbnails/* from course-content (public) to course-thumbnails
// and rewrite courses.thumbnail_url. Idempotent — re-running skips already-copied files.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Allow either a super_admin user OR a caller presenting the service role key directly.
  const authHeader = req.headers.get("Authorization") ?? "";
  const bearer = authHeader.replace(/^Bearer\s+/i, "");
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  let allowed = bearer === SERVICE_ROLE;
  if (!allowed) {
    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: u } = await userClient.auth.getUser();
    if (u?.user) {
      const { data: isAdmin } = await admin.rpc("is_super_admin", { _user_id: u.user.id });
      allowed = !!isAdmin;
    }
  }
  if (!allowed) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: corsHeaders });

  const results: { copied: string[]; skipped: string[]; rewritten: number; errors: string[] } = {
    copied: [], skipped: [], rewritten: 0, errors: [],
  };

  // Recursively list all files under thumbnails/
  async function listAll(prefix: string): Promise<string[]> {
    const out: string[] = [];
    const { data, error } = await admin.storage.from("course-content").list(prefix, { limit: 1000 });
    if (error) { results.errors.push(`list ${prefix}: ${error.message}`); return out; }
    for (const item of data ?? []) {
      const full = prefix ? `${prefix}/${item.name}` : item.name;
      // Folders have id === null
      if (item.id === null) out.push(...(await listAll(full)));
      else out.push(full);
    }
    return out;
  }

  const files = await listAll("thumbnails");

  for (const path of files) {
    try {
      // Check if already exists in destination
      const folder = path.split("/").slice(0, -1).join("/");
      const name = path.split("/").pop()!;
      const { data: existing } = await admin.storage.from("course-thumbnails").list(folder, { search: name, limit: 1 });
      if (existing && existing.some((f) => f.name === name)) {
        results.skipped.push(path);
        continue;
      }
      const { data: blob, error: dlErr } = await admin.storage.from("course-content").download(path);
      if (dlErr || !blob) { results.errors.push(`download ${path}: ${dlErr?.message}`); continue; }
      const { error: upErr } = await admin.storage.from("course-thumbnails").upload(path, blob, {
        contentType: blob.type || "image/png",
        upsert: true,
      });
      if (upErr) { results.errors.push(`upload ${path}: ${upErr.message}`); continue; }
      results.copied.push(path);
    } catch (e) {
      results.errors.push(`${path}: ${(e as Error).message}`);
    }
  }

  // Rewrite courses.thumbnail_url
  const oldPrefix = `${SUPABASE_URL}/storage/v1/object/public/course-content/`;
  const newPrefix = `${SUPABASE_URL}/storage/v1/object/public/course-thumbnails/`;
  const { data: courses } = await admin
    .from("courses")
    .select("id, thumbnail_url")
    .like("thumbnail_url", `${oldPrefix}thumbnails/%`);
  for (const c of courses ?? []) {
    const newUrl = (c.thumbnail_url as string).replace(oldPrefix, newPrefix);
    const { error } = await admin.from("courses").update({ thumbnail_url: newUrl }).eq("id", c.id);
    if (error) results.errors.push(`update course ${c.id}: ${error.message}`);
    else results.rewritten++;
  }

  return new Response(JSON.stringify(results, null, 2), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
