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

    const { data: roleRow } = await admin
      .from("user_roles").select("role")
      .eq("user_id", caller.id).eq("role", "admin").maybeSingle();
    if (!roleRow) return json(403, { error: "Admin only" });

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

    return json(400, { error: "Unknown action" });
  } catch (e) {
    return json(500, { error: (e as Error).message });
  }
});
