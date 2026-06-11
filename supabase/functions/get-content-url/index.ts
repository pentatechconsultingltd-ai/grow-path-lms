// Issues a short-lived signed URL for a file in the private `course-content` bucket
// if the caller is the owner, an admin, or enrolled in a course the file belongs to.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PUBLIC_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/course-content/`;
const SIGN_PREFIX = `${SUPABASE_URL}/storage/v1/object/sign/course-content/`;

// Extract object path from either a public URL or a raw storage path.
function extractPath(input: string): string | null {
  if (!input) return null;
  if (input.startsWith(PUBLIC_PREFIX)) return decodeURIComponent(input.slice(PUBLIC_PREFIX.length).split("?")[0]);
  if (input.startsWith(SIGN_PREFIX)) return decodeURIComponent(input.slice(SIGN_PREFIX.length).split("?")[0]);
  // Treat as relative path
  return input.replace(/^\/+/, "");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { url: input, expiresIn } = await req.json();
    const path = extractPath(input);
    if (!path) return new Response(JSON.stringify({ error: "invalid url" }), { status: 400, headers: corsHeaders });

    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(SUPABASE_URL, ANON, { global: { headers: { Authorization: authHeader } } });
    const { data: u } = await userClient.auth.getUser();
    if (!u?.user) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: corsHeaders });

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Authorize: owner, admin, or has enrollment access via lessons/lesson_resources
    const fullUrl = input.startsWith("http") ? input : `${PUBLIC_PREFIX}${path}`;
    const { data: canAccess } = await admin.rpc("user_can_access_lesson_file", {
      _user_id: u.user.id,
      _file_url: fullUrl,
    });

    let allowed = !!canAccess;
    if (!allowed) {
      // Owner check (path convention: <kind>/<owner_user_id>/<file>)
      const parts = path.split("/");
      if (parts.length >= 2 && parts[1] === u.user.id) allowed = true;
    }
    if (!allowed) {
      const { data: isAdmin } = await admin.rpc("is_super_admin", { _user_id: u.user.id });
      if (isAdmin) allowed = true;
    }
    if (!allowed) return new Response(JSON.stringify({ error: "forbidden" }), { status: 403, headers: corsHeaders });

    const { data, error } = await admin.storage
      .from("course-content")
      .createSignedUrl(path, Number(expiresIn) > 0 ? Number(expiresIn) : 3600);
    if (error || !data) return new Response(JSON.stringify({ error: error?.message ?? "sign failed" }), { status: 500, headers: corsHeaders });

    return new Response(JSON.stringify({ signedUrl: data.signedUrl }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: corsHeaders });
  }
});
