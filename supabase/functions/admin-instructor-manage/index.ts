import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function findUserByEmail(admin: ReturnType<typeof createClient>, email: string) {
  const normalized = email.trim().toLowerCase();

  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;

    const existing = data.users.find((user) => user.email?.trim().toLowerCase() === normalized);
    if (existing) return existing;
    if (data.users.length < 1000) break;
  }

  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json(401, { error: "Missing authorization" });

    const url = Deno.env.get("SUPABASE_URL")!;
    const srk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, srk);

    const { data: { user: caller }, error: authErr } =
      await admin.auth.getUser(auth.replace("Bearer ", ""));
    if (authErr || !caller) return json(401, { error: "Unauthorized" });

    const { data: roleRows } = await admin
      .from("user_roles").select("role")
      .eq("user_id", caller.id)
      .in("role", ["admin", "super_admin"]);
    if (!roleRows || roleRows.length === 0) return json(403, { error: "Admin only" });

    const body = await req.json();
    const action: string = body.action;

    if (action === "create") {
      const { email, password, full_name, bio } = body;
      if (!email || !password) return json(400, { error: "email & password required" });

      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: { full_name: full_name || "", role: "instructor" },
      });
      if (createErr) return json(400, { error: createErr.message });

      const uid = created.user!.id;
      // handle_new_user trigger inserts profile + student role; force instructor role + bio
      await admin.from("user_roles").update({ role: "instructor" }).eq("user_id", uid);
      if (bio) await admin.from("profiles").update({ bio }).eq("user_id", uid);
      return json(200, { user_id: uid });
    }

    if (action === "suspend") {
      const { user_id, suspended } = body;
      if (!user_id) return json(400, { error: "user_id required" });
      // Block/unblock auth login by banning the user
      const { error } = await admin.auth.admin.updateUserById(user_id, {
        ban_duration: suspended ? "876000h" : "none",
      } as any);
      if (error) return json(400, { error: error.message });
      await admin.from("profiles").update({ is_suspended: !!suspended }).eq("user_id", user_id);
      return json(200, { ok: true });
    }

    if (action === "fire") {
      const { user_id } = body;
      if (!user_id) return json(400, { error: "user_id required" });
      const { error } = await admin.auth.admin.deleteUser(user_id);
      if (error) return json(400, { error: error.message });
      return json(200, { ok: true });
    }

    if (action === "approve_application") {
      const { application_id, password } = body;
      if (!application_id || !password) return json(400, { error: "application_id & password required" });

      const { data: app, error: appErr } = await admin
        .from("instructor_applications")
        .select("*")
        .eq("id", application_id)
        .maybeSingle();
      if (appErr || !app) return json(404, { error: "Application not found" });
      if (app.status === "approved") return json(400, { error: "Already approved" });

      const email = String(app.email).trim().toLowerCase();
      const full_name = app.full_name || "";
      const bio = app.expertise || null;

      let uid: string;
      const existingUser = await findUserByEmail(admin, email);

      if (existingUser) {
        uid = existingUser.id;
        const { error: updateAuthErr } = await admin.auth.admin.updateUserById(uid, {
          password,
          email_confirm: true,
          user_metadata: { ...(existingUser.user_metadata ?? {}), full_name, role: "instructor" },
        });
        if (updateAuthErr) return json(400, { error: updateAuthErr.message });
      } else {
        const { data: created, error: createErr } = await admin.auth.admin.createUser({
          email, password, email_confirm: true,
          user_metadata: { full_name, role: "instructor" },
        });
        if (createErr) return json(400, { error: createErr.message });
        uid = created.user!.id;
      }

      await admin.from("user_roles").delete().eq("user_id", uid).neq("role", "super_admin");
      const { error: roleErr } = await admin
        .from("user_roles")
        .upsert({ user_id: uid, role: "instructor" }, { onConflict: "user_id,role" });
      if (roleErr) return json(400, { error: roleErr.message });

      await admin.from("profiles").upsert({ user_id: uid, full_name, bio }, { onConflict: "user_id" });

      await admin.from("instructor_applications").update({
        status: "approved",
        reviewed_by: caller.id,
        reviewed_at: new Date().toISOString(),
        created_user_id: uid,
      }).eq("id", application_id);

      // Send credentials email (non-fatal)
      try {
        const origin = req.headers.get("origin") || "";
        await admin.functions.invoke("send-transactional-email", {
          body: {
            templateName: "member-welcome",
            recipientEmail: email,
            idempotencyKey: `instructor-welcome-${uid}`,
            templateData: {
              name: full_name, email, password,
              loginUrl: origin ? `${origin}/login` : "",
            },
          },
        });
      } catch (_) { /* non-fatal */ }

      return json(200, { user_id: uid });
    }

    if (action === "reject_application") {
      const { application_id, note } = body;
      if (!application_id) return json(400, { error: "application_id required" });
      const { error } = await admin.from("instructor_applications").update({
        status: "rejected",
        review_note: note || null,
        reviewed_by: caller.id,
        reviewed_at: new Date().toISOString(),
      }).eq("id", application_id);
      if (error) return json(400, { error: error.message });
      return json(200, { ok: true });
    }

    return json(400, { error: "Unknown action" });
  } catch (e) {
    return json(500, { error: (e as Error).message });
  }
});
