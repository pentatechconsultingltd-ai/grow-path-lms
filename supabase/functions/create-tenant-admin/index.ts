import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (s: number, b: unknown) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

function genPassword(length = 14) {
  const upper = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*?";
  const all = upper + lower + digits + symbols;
  // Guarantee at least one from each pool
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  let out = pick(upper) + pick(lower) + pick(digits) + pick(symbols);
  for (let i = out.length; i < length; i++) out += pick(all);
  // Shuffle
  return out.split("").sort(() => Math.random() - 0.5).join("");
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

    // Only super admins can provision tenant admins
    const { data: roleRow } = await admin
      .from("user_roles").select("role")
      .eq("user_id", caller.id).eq("role", "admin").maybeSingle();
    if (!roleRow) return json(403, { error: "Super admin only" });

    const body = await req.json();
    const { tenant_id, email, full_name, password, mode } = body as {
      tenant_id: string; email: string; full_name?: string;
      password?: string; mode: "manual" | "generated";
    };

    if (!tenant_id || !email) return json(400, { error: "tenant_id and email required" });

    let finalPassword = "";
    if (mode === "manual") {
      if (!password || password.length < 8) return json(400, { error: "Password must be at least 8 characters" });
      finalPassword = password;
    } else {
      finalPassword = genPassword(14);
    }

    // Look up tenant for return value
    const { data: tenant } = await admin.from("tenants")
      .select("id, name, slug").eq("id", tenant_id).maybeSingle();
    if (!tenant) return json(404, { error: "Tenant not found" });

    // Try to create the user; if exists, reuse them
    let userId: string | null = null;
    let createdNew = false;

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email, password: finalPassword, email_confirm: true,
      user_metadata: { full_name: full_name || "", role: "admin", tenant_id },
    });

    if (createErr) {
      const { data: list } = await admin.auth.admin.listUsers();
      const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
      if (!existing) return json(400, { error: createErr.message });
      userId = existing.id;
      // Reset their password to the new one
      await admin.auth.admin.updateUserById(userId, { password: finalPassword });
    } else {
      userId = created.user!.id;
      createdNew = true;
    }

    // Ensure profile + tenant_id stamp
    await admin.from("profiles")
      .update({ tenant_id, full_name: full_name || null })
      .eq("user_id", userId!);

    // Ensure role row → admin (handle_new_user trigger creates a 'student' row by default)
    const { data: existingRole } = await admin.from("user_roles")
      .select("id").eq("user_id", userId!).maybeSingle();
    if (existingRole) {
      await admin.from("user_roles").update({ role: "admin", tenant_id }).eq("user_id", userId!);
    } else {
      await admin.from("user_roles").insert({ user_id: userId!, role: "admin", tenant_id });
    }

    // Link to tenant_admins (idempotent)
    const { data: existingTA } = await admin.from("tenant_admins")
      .select("id").eq("tenant_id", tenant_id).eq("user_id", userId!).maybeSingle();
    if (!existingTA) {
      await admin.from("tenant_admins").insert({ tenant_id, user_id: userId! });
    }

    // Activity log
    await admin.from("tenant_activity_log").insert({
      tenant_id, actor_id: caller.id,
      action: createdNew ? "tenant_admin.created" : "tenant_admin.password_reset",
      target_type: "user", target_id: userId,
      metadata: { email, full_name: full_name || null },
    });

    return json(200, {
      user_id: userId,
      created: createdNew,
      email,
      password: finalPassword,
      login_url: `https://${tenant.slug}.cloudproject.click/login`,
    });
  } catch (e) {
    return json(500, { error: (e as Error).message });
  }
});
