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

    if (action === "validate") {
      const token = url.searchParams.get("token");
      if (!token) return json({ error: "Token required" }, 400);

      const { data: inv, error } = await supabase
        .from("student_invitations")
        .select("id, email, full_name, institution_id, course_ids, status, expires_at")
        .eq("token", token)
        .maybeSingle();

      if (error || !inv) return json({ error: "Invalid invitation" }, 404);
      if (inv.status === "accepted") return json({ error: "Invitation already used" }, 400);
      if (inv.status === "revoked") return json({ error: "Invitation revoked" }, 400);
      if (new Date(inv.expires_at) < new Date()) {
        await supabase.from("student_invitations").update({ status: "expired" }).eq("id", inv.id);
        return json({ error: "Invitation expired" }, 400);
      }

      // Fetch course details
      const { data: courses } = await supabase
        .from("courses")
        .select("id, title, thumbnail_url")
        .in("id", inv.course_ids.length ? inv.course_ids : ["00000000-0000-0000-0000-000000000000"]);

      let institution = null;
      if (inv.institution_id) {
        const { data: inst } = await supabase
          .from("institutions")
          .select("id, name")
          .eq("id", inv.institution_id)
          .maybeSingle();
        institution = inst;
      }

      return json({ invitation: inv, courses: courses ?? [], institution });
    }

    if (action === "accept") {
      const body = await req.json();
      const { token, password } = body;
      if (!token || !password || password.length < 6) {
        return json({ error: "Invalid input" }, 400);
      }

      const { data: inv } = await supabase
        .from("student_invitations")
        .select("*")
        .eq("token", token)
        .maybeSingle();

      if (!inv) return json({ error: "Invalid invitation" }, 404);
      if (inv.status !== "pending") return json({ error: "Invitation no longer valid" }, 400);
      if (new Date(inv.expires_at) < new Date()) return json({ error: "Invitation expired" }, 400);

      // Create user
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: inv.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: inv.full_name, role: "student" },
      });

      if (createErr || !created.user) {
        return json({ error: createErr?.message ?? "Failed to create account" }, 400);
      }

      const userId = created.user.id;

      // Enroll in assigned courses
      if (inv.course_ids?.length) {
        const enrollments = inv.course_ids.map((cid: string) => ({
          user_id: userId,
          course_id: cid,
        }));
        await supabase.from("enrollments").insert(enrollments);
      }

      // Add to institution + auto-enroll in institution courses
      if (inv.institution_id) {
        await supabase.from("institution_members").insert({
          user_id: userId,
          institution_id: inv.institution_id,
        });

        const { data: instCourses } = await supabase
          .from("institution_courses")
          .select("course_id")
          .eq("institution_id", inv.institution_id);

        if (instCourses?.length) {
          const extra = instCourses
            .filter((c) => !inv.course_ids.includes(c.course_id))
            .map((c) => ({ user_id: userId, course_id: c.course_id }));
          if (extra.length) await supabase.from("enrollments").insert(extra);
        }
      }

      // Mark invitation accepted
      await supabase
        .from("student_invitations")
        .update({
          status: "accepted",
          accepted_at: new Date().toISOString(),
          accepted_user_id: userId,
        })
        .eq("id", inv.id);

      return json({ success: true, email: inv.email });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
