/*
 * create-tenant-admin
 *
 * Provisions (or repairs) the admin user for a tenant.
 *
 * Required environment variables (set automatically by Lovable Cloud):
 *   - SUPABASE_URL              Project URL
 *   - SUPABASE_SERVICE_ROLE_KEY Service role key — REQUIRED for auth.admin.*
 *
 * Request body:
 *   {
 *     tenant_id: string,
 *     email: string,
 *     full_name?: string,
 *     password?: string,                // required when mode="manual"
 *     mode: "manual" | "generated",
 *     rollback_on_failure?: boolean     // delete the tenant row if provisioning fails
 *   }
 *
 * Behaviour:
 *   - 401 if no caller JWT.
 *   - 403 if caller is not super_admin (or legacy "admin").
 *   - If the email already exists in auth.users, the existing user is reused
 *     and linked to the new tenant (NOT a hard failure).
 *   - If anything fails after the auth-check AND rollback_on_failure=true,
 *     the tenant row is deleted so the database is never half-provisioned.
 */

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
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  let out = pick(upper) + pick(lower) + pick(digits) + pick(symbols);
  for (let i = out.length; i < length; i++) out += pick(all);
  return out.split("").sort(() => Math.random() - 0.5).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // ---- Required env (fail fast, never silently) ----
  const url = Deno.env.get("SUPABASE_URL");
  const srk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !srk) {
    console.error("[create-tenant-admin] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    return json(500, { error: "Server misconfigured: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set." });
  }

  const admin = createClient(url, srk);

  // We track these so we can rollback the tenant row if anything past auth fails.
  let tenantIdForRollback: string | null = null;
  let rollbackOnFailure = false;

  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json(401, { error: "Missing authorization" });

    const { data: { user: caller }, error: aerr } =
      await admin.auth.getUser(auth.replace("Bearer ", ""));
    if (aerr || !caller) return json(401, { error: "Unauthorized" });

    // Accept both legacy 'admin' and canonical 'super_admin'.
    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .in("role", ["admin", "super_admin"])
      .maybeSingle();
    if (!roleRow) return json(403, { error: "Super admin only" });

    const body = await req.json();
    const { tenant_id, email, full_name, password, mode, rollback_on_failure } = body as {
      tenant_id: string; email: string; full_name?: string;
      password?: string; mode: "manual" | "generated";
      rollback_on_failure?: boolean;
    };

    if (!tenant_id || !email) return json(400, { error: "tenant_id and email required" });

    tenantIdForRollback = tenant_id;
    rollbackOnFailure = !!rollback_on_failure;

    let finalPassword = "";
    if (mode === "manual") {
      if (!password || password.length < 8) return json(400, { error: "Password must be at least 8 characters" });
      finalPassword = password;
    } else {
      finalPassword = genPassword(14);
    }

    const { data: tenant } = await admin.from("tenants")
      .select("id, name, slug").eq("id", tenant_id).maybeSingle();
    if (!tenant) return json(404, { error: "Tenant not found" });

    // ---- Create or reuse the auth user ----
    let userId: string | null = null;
    let createdNew = false;

    // NOTE: do NOT seed role:"tenant_admin" in user_metadata. The handle_new_user
    // trigger would insert it into user_roles WITHOUT tenant_id, which the
    // user_roles_guard trigger rejects ("tenant_admin rows require tenant_id"),
    // causing auth.admin.createUser to fail with "Database error creating new user".
    // We assign the correct role + tenant_id ourselves a few lines below.
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: finalPassword,
      email_confirm: true,
      user_metadata: { full_name: full_name || "", pending_tenant_id: tenant_id },
    });

    if (createErr) {
      const msg = (createErr.message || "").toLowerCase();
      const alreadyExists =
        msg.includes("already") || msg.includes("registered") || msg.includes("exists");
      if (!alreadyExists) {
        throw new Error(createErr.message);
      }
      // Look up existing user by email and reuse them.
      const { data: list, error: listErr } = await admin.auth.admin.listUsers();
      if (listErr) throw new Error(listErr.message);
      const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
      if (!existing) throw new Error("Email exists but user lookup failed");
      userId = existing.id;
      // Reset their password so the admin can hand it over.
      await admin.auth.admin.updateUserById(userId, { password: finalPassword });
    } else {
      userId = created.user!.id;
      createdNew = true;
    }

    // ---- Profile + role + tenant_admins (idempotent) ----
    await admin.from("profiles")
      .update({ tenant_id, full_name: full_name || null })
      .eq("user_id", userId!);

    const { data: existingRole } = await admin.from("user_roles")
      .select("id").eq("user_id", userId!).maybeSingle();
    if (existingRole) {
      await admin.from("user_roles").update({ role: "tenant_admin", tenant_id }).eq("user_id", userId!);
    } else {
      await admin.from("user_roles").insert({ user_id: userId!, role: "tenant_admin", tenant_id });
    }

    const { data: existingTA } = await admin.from("tenant_admins")
      .select("id").eq("tenant_id", tenant_id).eq("user_id", userId!).maybeSingle();
    if (!existingTA) {
      await admin.from("tenant_admins").insert({ tenant_id, user_id: userId! });
    }

    await admin.from("tenant_activity_log").insert({
      tenant_id, actor_id: caller.id,
      action: createdNew ? "tenant_admin.created" : "tenant_admin.linked",
      target_type: "user", target_id: userId,
      metadata: { email, full_name: full_name || null, reused_existing: !createdNew },
    });

    return json(200, {
      user_id: userId,
      created: createdNew,
      email,
      password: finalPassword,
      login_url: `https://${tenant.slug}.cloudproject.click/login`,
    });
  } catch (e) {
    const message = (e as Error).message || "Provisioning failed";
    console.error("[create-tenant-admin] failed:", message);

    // Atomic rollback — only when the caller asked for it (initial create flow).
    if (rollbackOnFailure && tenantIdForRollback) {
      try {
        await admin.from("tenants").delete().eq("id", tenantIdForRollback);
        console.log("[create-tenant-admin] rolled back tenant", tenantIdForRollback);
      } catch (rbErr) {
        console.error("[create-tenant-admin] rollback failed:", (rbErr as Error).message);
      }
    }

    return json(500, { error: message, rolled_back: rollbackOnFailure });
  }
});
