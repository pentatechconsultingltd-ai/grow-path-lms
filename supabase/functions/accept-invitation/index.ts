import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action") ?? "validate";

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // ---------- auth helper: ensure caller is admin or instructor ----------
    const requireStaff = async (): Promise<{ userId: string; role: "admin" | "instructor" } | Response> => {
      const authHeader = req.headers.get("Authorization") ?? "";
      const token = authHeader.replace("Bearer ", "").trim();
      if (!token) return json({ error: "Authentication required" }, 401);

      const { data: userData, error: userErr } = await supabase.auth.getUser(token);
      if (userErr || !userData?.user) return json({ error: "Invalid session" }, 401);

      const userId = userData.user.id;
      const { data: roles } = await supabase
        .from("user_roles").select("role").eq("user_id", userId);
      const roleSet = new Set((roles ?? []).map((r: any) => r.role));
      if (roleSet.has("admin")) return { userId, role: "admin" };
      if (roleSet.has("instructor")) return { userId, role: "instructor" };
      return json({ error: "You don't have permission to send invitations." }, 403);
    };

    // ---------- helpers ----------
    const getExpiryHours = async (): Promise<number> => {
      const { data } = await supabase
        .from("platform_settings")
        .select("value")
        .eq("key", "invitation_expiry_hours")
        .maybeSingle();
      const v = data?.value;
      const n = typeof v === "number" ? v : Number(v);
      return Number.isFinite(n) && n > 0 ? n : 48;
    };

    const generateToken = () =>
      crypto.randomUUID().replace(/-/g, "") +
      crypto.randomUUID().replace(/-/g, "").slice(0, 16);

    const appOrigin = req.headers.get("origin") || req.headers.get("referer") || "";
    const cleanOrigin = appOrigin ? new URL(appOrigin).origin : "";

    const sendInvitationEmail = async (inv: any, courseTitles: string[], institutionName: string | null) => {
      const inviteUrl = `${cleanOrigin}/invite/${inv.token}`;
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      try {
        const res = await fetch(`${supabaseUrl}/functions/v1/send-transactional-email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${serviceKey}`,
            "apikey": serviceKey,
          },
          body: JSON.stringify({
            templateName: "student-invitation",
            recipientEmail: inv.email,
            idempotencyKey: `invite-${inv.id}-${inv.token.slice(0, 8)}`,
            templateData: {
              fullName: inv.full_name,
              inviteUrl,
              courses: courseTitles,
              institutionName,
              expiresAt: inv.expires_at,
            },
          }),
        });
        if (!res.ok) {
          const txt = await res.text();
          console.error("send invitation email failed:", res.status, txt);
        }
      } catch (e) {
        console.error("send invitation email exception:", e);
      }
    };

    // ---------- VALIDATE ----------
    if (action === "validate") {
      const token = url.searchParams.get("token");
      if (!token) return json({ error: "Token required" }, 400);

      const { data: inv, error } = await supabase
        .from("student_invitations")
        .select("id, email, full_name, institution_id, course_ids, status, expires_at")
        .eq("token", token)
        .maybeSingle();

      if (error || !inv) return json({ error: "This invitation could not be found." }, 404);
      if (inv.status === "accepted")
        return json({ error: "This invitation has already been used. Please sign in instead." }, 400);
      if (inv.status === "revoked")
        return json({ error: "This invitation was revoked by an admin." }, 400);
      if (new Date(inv.expires_at) < new Date()) {
        await supabase.from("student_invitations").update({ status: "expired" }).eq("id", inv.id);
        return json({ error: "This invitation has expired. Please ask the admin to resend it." }, 400);
      }

      const { data: courses } = await supabase
        .from("courses")
        .select("id, title, thumbnail_url")
        .in("id", inv.course_ids.length ? inv.course_ids : ["00000000-0000-0000-0000-000000000000"]);

      let institution = null;
      if (inv.institution_id) {
        const { data: inst } = await supabase
          .from("institutions").select("id, name").eq("id", inv.institution_id).maybeSingle();
        institution = inst;
      }
      return json({ invitation: inv, courses: courses ?? [], institution });
    }

    // ---------- ACCEPT ----------
    if (action === "accept") {
      const body = await req.json();
      const { token, password } = body;
      if (!token || !password || password.length < 6) return json({ error: "Invalid input" }, 400);

      const { data: inv } = await supabase
        .from("student_invitations").select("*").eq("token", token).maybeSingle();
      if (!inv) return json({ error: "Invalid invitation" }, 404);
      if (inv.status !== "pending") return json({ error: "Invitation no longer valid" }, 400);
      if (new Date(inv.expires_at) < new Date()) return json({ error: "Invitation expired" }, 400);

      // Prevent duplicate accounts
      const { data: existingList } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const existing = existingList?.users?.find(
        (u: any) => (u.email ?? "").toLowerCase() === inv.email.toLowerCase()
      );
      if (existing) {
        return json({ error: "An account with this email already exists. Please sign in." }, 400);
      }

      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: inv.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: inv.full_name, role: "student" },
      });
      if (createErr || !created.user) return json({ error: createErr?.message ?? "Failed to create account" }, 400);

      const userId = created.user.id;

      if (inv.course_ids?.length) {
        const enrollments = inv.course_ids.map((cid: string) => ({ user_id: userId, course_id: cid }));
        await supabase.from("enrollments").insert(enrollments);
      }
      if (inv.institution_id) {
        await supabase.from("institution_members").insert({ user_id: userId, institution_id: inv.institution_id });
        const { data: instCourses } = await supabase
          .from("institution_courses").select("course_id").eq("institution_id", inv.institution_id);
        if (instCourses?.length) {
          const extra = instCourses
            .filter((c) => !inv.course_ids.includes(c.course_id))
            .map((c) => ({ user_id: userId, course_id: c.course_id }));
          if (extra.length) await supabase.from("enrollments").insert(extra);
        }
      }

      await supabase.from("student_invitations")
        .update({ status: "accepted", accepted_at: new Date().toISOString(), accepted_user_id: userId })
        .eq("id", inv.id);

      return json({ success: true, email: inv.email });
    }

    // ---------- CREATE (single invitation, with email) ----------
    if (action === "create") {
      const auth = await requireStaff();
      if (auth instanceof Response) return auth;

      const body = await req.json();
      const { full_name, email, course_ids = [], institution_id = null } = body;
      if (!full_name || !email) return json({ error: "Missing required fields" }, 400);
      const invited_by = auth.userId;

      const cleanEmail = String(email).toLowerCase().trim();
      const replaceExisting = body.replace_existing === true;

      // Check for active pending invite
      const { data: existing } = await supabase
        .from("student_invitations")
        .select("id, status")
        .ilike("email", cleanEmail)
        .eq("status", "pending")
        .maybeSingle();
      if (existing) {
        if (!replaceExisting) {
          // Return 200 so the client receives the body. UI can offer to resend.
          return json({
            error: "A pending invitation already exists for this email.",
            code: "pending_exists",
            existing_id: existing.id,
          });
        }
        // Revoke previous pending so we can create a fresh one
        await supabase.from("student_invitations")
          .update({ status: "revoked", updated_at: new Date().toISOString() })
          .eq("id", existing.id);
      }

      // Check for existing user
      const { data: existingList } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const existsUser = existingList?.users?.some((u: any) => (u.email ?? "").toLowerCase() === cleanEmail);
      if (existsUser) return json({ error: "An account with this email already exists.", code: "user_exists" });

      const hours = await getExpiryHours();
      const expiresAt = new Date(Date.now() + hours * 3600 * 1000).toISOString();

      const { data: inv, error } = await supabase.from("student_invitations").insert({
        full_name, email: cleanEmail,
        token: generateToken(),
        institution_id, course_ids, invited_by,
        expires_at: expiresAt,
      }).select().single();
      if (error || !inv) return json({ error: error?.message ?? "Failed to create" }, 400);

      // Lookup course titles + institution name
      const { data: courses } = course_ids.length
        ? await supabase.from("courses").select("title").in("id", course_ids)
        : { data: [] as any[] };
      let institutionName: string | null = null;
      if (institution_id) {
        const { data: inst } = await supabase.from("institutions").select("name").eq("id", institution_id).maybeSingle();
        institutionName = inst?.name ?? null;
      }
      await sendInvitationEmail(inv, (courses ?? []).map((c: any) => c.title), institutionName);

      return json({ success: true, invitation: inv });
    }

    // ---------- RESEND ----------
    if (action === "resend") {
      const auth = await requireStaff();
      if (auth instanceof Response) return auth;

      const body = await req.json();
      const { id } = body;
      if (!id) return json({ error: "id required" }, 400);

      const { data: inv } = await supabase.from("student_invitations").select("*").eq("id", id).maybeSingle();
      if (!inv) return json({ error: "Invitation not found" }, 404);
      if (inv.status === "accepted") return json({ error: "Already accepted" }, 400);
      // Instructors can only resend their own invitations
      if (auth.role === "instructor" && inv.invited_by !== auth.userId) {
        return json({ error: "You can only resend invitations you created." }, 403);
      }

      const hours = await getExpiryHours();
      const newToken = generateToken();
      const newExpiry = new Date(Date.now() + hours * 3600 * 1000).toISOString();

      const { data: updated } = await supabase.from("student_invitations").update({
        token: newToken, expires_at: newExpiry, status: "pending", updated_at: new Date().toISOString(),
      }).eq("id", id).select().single();

      const { data: courses } = updated.course_ids?.length
        ? await supabase.from("courses").select("title").in("id", updated.course_ids)
        : { data: [] as any[] };
      let institutionName: string | null = null;
      if (updated.institution_id) {
        const { data: inst } = await supabase.from("institutions").select("name").eq("id", updated.institution_id).maybeSingle();
        institutionName = inst?.name ?? null;
      }
      await sendInvitationEmail(updated, (courses ?? []).map((c: any) => c.title), institutionName);

      return json({ success: true, invitation: updated });
    }

    // ---------- BULK CREATE (CSV) ----------
    if (action === "bulk") {
      const auth = await requireStaff();
      if (auth instanceof Response) return auth;

      const body = await req.json();
      const { rows } = body as {
        rows: Array<{ full_name: string; email: string; course_titles?: string[]; institution_name?: string }>;
      };
      if (!Array.isArray(rows)) return json({ error: "Invalid payload" }, 400);
      const invited_by = auth.userId;

      // Preload references
      const { data: allCourses } = await supabase.from("courses").select("id, title");
      const { data: allInst } = await supabase.from("institutions").select("id, name");
      const { data: usersList } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const existingEmails = new Set((usersList?.users ?? []).map((u: any) => (u.email ?? "").toLowerCase()));

      const titleMap = new Map<string, string>(
        (allCourses ?? []).map((c: any) => [c.title.toLowerCase(), c.id])
      );
      const instMap = new Map<string, string>(
        (allInst ?? []).map((i: any) => [i.name.toLowerCase(), i.id])
      );

      const hours = await getExpiryHours();
      const results = { success: 0, skipped: 0, failed: 0, errors: [] as string[] };

      for (const r of rows) {
        const email = (r.email ?? "").toLowerCase().trim();
        const fullName = (r.full_name ?? "").trim();
        if (!email || !fullName) { results.failed++; results.errors.push(`Missing name/email: ${email || fullName}`); continue; }
        if (existingEmails.has(email)) { results.skipped++; results.errors.push(`Account exists: ${email}`); continue; }

        // Skip duplicate pending
        const { data: dup } = await supabase
          .from("student_invitations").select("id").ilike("email", email).eq("status", "pending").maybeSingle();
        if (dup) { results.skipped++; results.errors.push(`Already pending: ${email}`); continue; }

        const courseIds = (r.course_titles ?? [])
          .map((t) => titleMap.get(t.toLowerCase().trim()))
          .filter(Boolean) as string[];
        const institutionId = r.institution_name ? (instMap.get(r.institution_name.toLowerCase().trim()) ?? null) : null;

        const expiresAt = new Date(Date.now() + hours * 3600 * 1000).toISOString();
        const { data: inv, error } = await supabase.from("student_invitations").insert({
          full_name: fullName, email, token: generateToken(),
          institution_id: institutionId, course_ids: courseIds, invited_by, expires_at: expiresAt,
        }).select().single();

        if (error || !inv) { results.failed++; results.errors.push(`${email}: ${error?.message}`); continue; }

        const courseTitles = (allCourses ?? []).filter((c: any) => courseIds.includes(c.id)).map((c: any) => c.title);
        const institutionName = institutionId
          ? ((allInst ?? []).find((i: any) => i.id === institutionId)?.name ?? null) : null;
        await sendInvitationEmail(inv, courseTitles, institutionName);
        results.success++;
      }

      return json({ success: true, results });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
