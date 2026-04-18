import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (s: number, b: unknown) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

function genPassword() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let p = "";
  for (let i = 0; i < 12; i++) p += chars[Math.floor(Math.random() * chars.length)];
  return p + "!9";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json(401, { error: "Missing authorization" });

    const url = Deno.env.get("SUPABASE_URL")!;
    const srk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, srk);

    const { data: { user: caller }, error: aerr } =
      await admin.auth.getUser(auth.replace("Bearer ", ""));
    if (aerr || !caller) return json(401, { error: "Unauthorized" });

    const { data: roles } = await admin
      .from("user_roles").select("role").eq("user_id", caller.id);
    const isAdmin = roles?.some((r) => r.role === "admin");
    const isInstructor = roles?.some((r) => r.role === "instructor");
    if (!isAdmin && !isInstructor) return json(403, { error: "Staff only" });

    const { institution_id, full_name, email, course_ids } = await req.json();
    if (!institution_id || !full_name || !email)
      return json(400, { error: "institution_id, full_name, email required" });

    const tempPassword = genPassword();
    let userId: string | null = null;
    let createdNew = false;

    // Try create user
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email, password: tempPassword, email_confirm: true,
      user_metadata: { full_name, role: "student" },
    });

    if (createErr) {
      // If exists, look up
      const { data: list } = await admin.auth.admin.listUsers();
      const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
      if (!existing) return json(400, { error: createErr.message });
      userId = existing.id;
    } else {
      userId = created.user!.id;
      createdNew = true;
    }

    // Add to institution (idempotent)
    const { data: existingMember } = await admin
      .from("institution_members").select("id")
      .eq("institution_id", institution_id).eq("user_id", userId!).maybeSingle();
    if (!existingMember) {
      await admin.from("institution_members").insert({ institution_id, user_id: userId });
    }

    // Enroll in selected courses (idempotent)
    if (Array.isArray(course_ids) && course_ids.length) {
      for (const cid of course_ids) {
        const { data: en } = await admin.from("enrollments")
          .select("id").eq("user_id", userId!).eq("course_id", cid).maybeSingle();
        if (!en) await admin.from("enrollments").insert({ user_id: userId, course_id: cid });
      }
    }

    // Send credentials email if newly created
    if (createdNew) {
      try {
        await admin.functions.invoke("send-transactional-email", {
          body: {
            templateName: "member-welcome",
            recipientEmail: email,
            idempotencyKey: `member-welcome-${userId}`,
            templateData: {
              name: full_name, email, password: tempPassword,
              loginUrl: `${url.replace(".supabase.co", "")}` // fallback; FE provides better URL
            },
          },
        });
      } catch (_) { /* non-fatal */ }
    }

    return json(200, { user_id: userId, created: createdNew, temp_password: createdNew ? tempPassword : null });
  } catch (e) {
    return json(500, { error: (e as Error).message });
  }
});
