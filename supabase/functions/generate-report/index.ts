// Required env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY
import { createClient } from "npm:@supabase/supabase-js@2";
import { jsPDF } from "npm:jspdf@2.5.1";
import autoTable from "npm:jspdf-autotable@3.8.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type ReportType = "completion" | "compliance" | "engagement";

interface Filters {
  cohort_ids?: string[];
  course_ids?: string[];
  date_from?: string;
  date_to?: string;
  status?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
function toCSV(rows: Record<string, unknown>[], headers: string[]): string {
  const head = headers.map(csvEscape).join(",");
  const body = rows.map((r) => headers.map((h) => csvEscape(r[h])).join(",")).join("\n");
  return head + "\n" + body;
}

async function loadTenant(admin: any, tenant_id: string) {
  const { data } = await admin.from("tenants").select("name, brand_color, logo_url").eq("id", tenant_id).maybeSingle();
  return data || { name: "Tenant", brand_color: "#3b82f6", logo_url: null };
}

function buildPdf(opts: {
  tenant: { name: string; brand_color: string };
  title: string;
  subtitle: string;
  summary: Array<{ label: string; value: string }>;
  table: { head: string[]; body: (string | number)[][] };
}): Uint8Array {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const brand = opts.tenant.brand_color || "#3b82f6";

  // header band
  doc.setFillColor(brand);
  doc.rect(0, 0, pageW, 60, "F");
  doc.setTextColor("#ffffff");
  doc.setFontSize(18);
  doc.text(opts.tenant.name, 40, 38);

  doc.setTextColor("#0f172a");
  doc.setFontSize(16);
  doc.text(opts.title, 40, 100);
  doc.setFontSize(10);
  doc.setTextColor("#64748b");
  doc.text(opts.subtitle, 40, 118);

  // summary
  let y = 150;
  doc.setFontSize(11);
  doc.setTextColor("#0f172a");
  opts.summary.forEach((s) => {
    doc.text(`${s.label}: `, 40, y);
    doc.setFont(undefined, "bold");
    doc.text(s.value, 180, y);
    doc.setFont(undefined, "normal");
    y += 18;
  });

  autoTable(doc, {
    startY: y + 12,
    head: [opts.table.head],
    body: opts.table.body,
    headStyles: { fillColor: brand, textColor: "#ffffff" },
    styles: { fontSize: 9, cellPadding: 4 },
    margin: { left: 40, right: 40 },
  });

  return new Uint8Array(doc.output("arraybuffer"));
}

async function buildCompletionReport(admin: any, tenant_id: string, filters: Filters) {
  // cohorts in tenant
  const cohorts = await admin.from("cohorts").select("id, name").eq("tenant_id", tenant_id);
  const cohortIds = (cohorts.data || []).map((c: any) => c.id);
  const cohortMap = new Map((cohorts.data || []).map((c: any) => [c.id, c.name]));

  // members
  const members = await admin
    .from("cohort_members")
    .select("user_id, cohort_id")
    .in("cohort_id", filters.cohort_ids?.length ? filters.cohort_ids : cohortIds.length ? cohortIds : ["00000000-0000-0000-0000-000000000000"]);

  const userIds = Array.from(new Set((members.data || []).map((m: any) => m.user_id)));

  // assigned courses via cohort_courses
  const cohortCourses = await admin
    .from("cohort_courses")
    .select("cohort_id, course_id, is_mandatory, deadline")
    .in("cohort_id", filters.cohort_ids?.length ? filters.cohort_ids : cohortIds);

  const courseIds = Array.from(new Set((cohortCourses.data || []).map((c: any) => c.course_id)));
  const filteredCourseIds = filters.course_ids?.length
    ? courseIds.filter((id) => filters.course_ids!.includes(id))
    : courseIds;

  const courses = filteredCourseIds.length
    ? await admin.from("courses").select("id, title").in("id", filteredCourseIds)
    : { data: [] };
  const courseMap = new Map((courses.data || []).map((c: any) => [c.id, c.title]));

  // profiles
  const profiles = userIds.length
    ? await admin.from("profiles").select("user_id, full_name").in("user_id", userIds)
    : { data: [] };
  const profileMap = new Map((profiles.data || []).map((p: any) => [p.user_id, p.full_name]));

  // enrollments
  const enrollments = userIds.length && filteredCourseIds.length
    ? await admin
        .from("enrollments")
        .select("user_id, course_id, enrolled_at, completed_at, last_accessed_at")
        .in("user_id", userIds)
        .in("course_id", filteredCourseIds)
    : { data: [] };

  // certificates
  const certs = userIds.length && filteredCourseIds.length
    ? await admin
        .from("certificates")
        .select("user_id, course_id, issued_at")
        .in("user_id", userIds)
        .in("course_id", filteredCourseIds)
    : { data: [] };
  const certMap = new Map((certs.data || []).map((c: any) => [`${c.user_id}:${c.course_id}`, c.issued_at]));

  const rows: Record<string, unknown>[] = [];
  let totalCompleted = 0;
  for (const m of members.data || []) {
    const courseAssignments = (cohortCourses.data || []).filter((cc: any) => cc.cohort_id === m.cohort_id);
    for (const cc of courseAssignments) {
      if (filters.course_ids?.length && !filters.course_ids.includes(cc.course_id)) continue;
      const en = (enrollments.data || []).find((e: any) => e.user_id === m.user_id && e.course_id === cc.course_id);
      const completed = !!en?.completed_at;
      if (completed) totalCompleted++;
      const status = !en ? "Not started" : completed ? "Completed" : "In progress";
      if (filters.status && status !== filters.status) continue;
      rows.push({
        Trainee: profileMap.get(m.user_id) || "—",
        Cohort: cohortMap.get(m.cohort_id) || "—",
        Course: courseMap.get(cc.course_id) || "—",
        Status: status,
        "Enrolled At": en?.enrolled_at?.slice(0, 10) || "—",
        "Completed At": en?.completed_at?.slice(0, 10) || "—",
        "Certificate Issued": certMap.get(`${m.user_id}:${cc.course_id}`)?.slice(0, 10) || "—",
      });
    }
  }

  const summary = {
    total_rows: rows.length,
    total_trainees: userIds.length,
    total_courses: filteredCourseIds.length,
    completed: totalCompleted,
    completion_rate: rows.length ? Math.round((totalCompleted / rows.length) * 100) : 0,
  };

  return { rows, summary };
}

async function buildComplianceReport(admin: any, tenant_id: string, filters: Filters) {
  const cohorts = await admin.from("cohorts").select("id, name").eq("tenant_id", tenant_id);
  const cohortIds = (cohorts.data || []).map((c: any) => c.id);
  const cohortMap = new Map((cohorts.data || []).map((c: any) => [c.id, c.name]));

  // mandatory only
  const cohortCourses = await admin
    .from("cohort_courses")
    .select("cohort_id, course_id, is_mandatory, deadline")
    .in("cohort_id", filters.cohort_ids?.length ? filters.cohort_ids : cohortIds.length ? cohortIds : ["00000000-0000-0000-0000-000000000000"])
    .eq("is_mandatory", true);

  const members = await admin
    .from("cohort_members")
    .select("user_id, cohort_id")
    .in("cohort_id", filters.cohort_ids?.length ? filters.cohort_ids : cohortIds);

  const userIds = Array.from(new Set((members.data || []).map((m: any) => m.user_id)));
  const courseIds = Array.from(new Set((cohortCourses.data || []).map((c: any) => c.course_id)));

  const courses = courseIds.length ? await admin.from("courses").select("id, title").in("id", courseIds) : { data: [] };
  const courseMap = new Map((courses.data || []).map((c: any) => [c.id, c.title]));

  const profiles = userIds.length
    ? await admin.from("profiles").select("user_id, full_name").in("user_id", userIds)
    : { data: [] };
  const profileMap = new Map((profiles.data || []).map((p: any) => [p.user_id, p.full_name]));

  const enrollments = userIds.length && courseIds.length
    ? await admin
        .from("enrollments")
        .select("user_id, course_id, completed_at")
        .in("user_id", userIds)
        .in("course_id", courseIds)
    : { data: [] };

  const rows: Record<string, unknown>[] = [];
  let onTime = 0, late = 0, missing = 0;
  for (const m of members.data || []) {
    const assigns = (cohortCourses.data || []).filter((cc: any) => cc.cohort_id === m.cohort_id);
    for (const cc of assigns) {
      const en = (enrollments.data || []).find((e: any) => e.user_id === m.user_id && e.course_id === cc.course_id);
      const deadline = cc.deadline ? new Date(cc.deadline) : null;
      let status: "On time" | "Late" | "Not completed";
      if (en?.completed_at) {
        if (!deadline || new Date(en.completed_at) <= deadline) { status = "On time"; onTime++; }
        else { status = "Late"; late++; }
      } else {
        status = "Not completed"; missing++;
      }
      rows.push({
        Trainee: profileMap.get(m.user_id) || "—",
        Cohort: cohortMap.get(m.cohort_id) || "—",
        Course: courseMap.get(cc.course_id) || "—",
        Deadline: cc.deadline || "—",
        "Completed At": en?.completed_at?.slice(0, 10) || "—",
        Status: status,
      });
    }
  }

  const total = rows.length;
  const summary = {
    total_assignments: total,
    on_time: onTime,
    late: late,
    not_completed: missing,
    compliance_rate: total ? Math.round(((onTime + late) / total) * 100) : 0,
  };
  return { rows, summary };
}

async function buildEngagementReport(admin: any, tenant_id: string, filters: Filters) {
  const cohorts = await admin.from("cohorts").select("id, name").eq("tenant_id", tenant_id);
  const cohortIds = (cohorts.data || []).map((c: any) => c.id);
  const members = await admin
    .from("cohort_members")
    .select("user_id, cohort_id")
    .in("cohort_id", filters.cohort_ids?.length ? filters.cohort_ids : cohortIds.length ? cohortIds : ["00000000-0000-0000-0000-000000000000"]);

  const userIds = Array.from(new Set((members.data || []).map((m: any) => m.user_id)));

  const profiles = userIds.length
    ? await admin.from("profiles").select("user_id, full_name").in("user_id", userIds)
    : { data: [] };
  const profileMap = new Map((profiles.data || []).map((p: any) => [p.user_id, p.full_name]));

  // enrollments give last_accessed_at as proxy for engagement
  const enrollments = userIds.length
    ? await admin
        .from("enrollments")
        .select("user_id, course_id, last_accessed_at, enrolled_at, completed_at")
        .in("user_id", userIds)
    : { data: [] };

  // lesson progress per user
  const progress = userIds.length
    ? await admin.from("lesson_progress").select("user_id, lesson_id, completed, completed_at, created_at").in("user_id", userIds)
    : { data: [] };

  // per trainee row
  const rows: Record<string, unknown>[] = [];
  for (const uid of userIds) {
    const userEnr = (enrollments.data || []).filter((e: any) => e.user_id === uid);
    const userProg = (progress.data || []).filter((p: any) => p.user_id === uid);
    const lastAccess = userEnr.reduce((acc: string | null, e: any) => {
      if (!e.last_accessed_at) return acc;
      if (!acc || e.last_accessed_at > acc) return e.last_accessed_at;
      return acc;
    }, null as string | null);
    rows.push({
      Trainee: profileMap.get(uid) || "—",
      "Active Enrollments": userEnr.length,
      "Lessons Completed": userProg.filter((p: any) => p.completed).length,
      "Last Login": lastAccess?.slice(0, 10) || "Never",
    });
  }

  // most accessed courses
  const courseCounts = new Map<string, number>();
  for (const e of enrollments.data || []) {
    courseCounts.set(e.course_id, (courseCounts.get(e.course_id) || 0) + 1);
  }
  const topCourseIds = Array.from(courseCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const courses = topCourseIds.length
    ? await admin.from("courses").select("id, title").in("id", topCourseIds.map(([id]) => id))
    : { data: [] };
  const courseMap = new Map((courses.data || []).map((c: any) => [c.id, c.title]));

  // lesson dropout: per lesson, started vs completed
  const lessonStarted = new Map<string, number>();
  const lessonCompleted = new Map<string, number>();
  for (const p of progress.data || []) {
    lessonStarted.set(p.lesson_id, (lessonStarted.get(p.lesson_id) || 0) + 1);
    if (p.completed) lessonCompleted.set(p.lesson_id, (lessonCompleted.get(p.lesson_id) || 0) + 1);
  }
  const dropoutEntries = Array.from(lessonStarted.entries()).map(([lid, started]) => {
    const done = lessonCompleted.get(lid) || 0;
    return { lesson_id: lid, started, dropoff: started > 0 ? Math.round(((started - done) / started) * 100) : 0 };
  }).sort((a, b) => b.dropoff - a.dropoff).slice(0, 10);

  const lessonsLookup = dropoutEntries.length
    ? await admin.from("lessons").select("id, title").in("id", dropoutEntries.map((d) => d.lesson_id))
    : { data: [] };
  const lessonMap = new Map((lessonsLookup.data || []).map((l: any) => [l.id, l.title]));

  const summary = {
    active_trainees: rows.filter((r: any) => r["Last Login"] !== "Never").length,
    total_trainees: rows.length,
    top_courses: topCourseIds.map(([id, n]) => ({ title: courseMap.get(id) || id, enrollments: n })),
    lesson_dropoff: dropoutEntries.map((d) => ({ lesson: lessonMap.get(d.lesson_id) || d.lesson_id, dropoff_pct: d.dropoff, started: d.started })),
  };
  return { rows, summary };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
  if (!SUPABASE_URL || !SERVICE_KEY || !ANON_KEY) return json({ error: "Missing env" }, 500);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: claimsData, error: claimsErr } = await userClient.auth.getClaims(authHeader.replace("Bearer ", ""));
  if (claimsErr || !claimsData?.claims) return json({ error: "Unauthorized" }, 401);
  const userId = claimsData.claims.sub as string;

  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  let body: { type: ReportType; tenant_id: string; filters?: Filters };
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  const { type, tenant_id, filters = {} } = body;
  if (!["completion", "compliance", "engagement"].includes(type)) return json({ error: "Invalid type" }, 400);
  if (!tenant_id) return json({ error: "tenant_id required" }, 400);

  // authz: tenant_admin or super_admin
  const [{ data: isTenantAdmin }, { data: isSuper }] = await Promise.all([
    admin.rpc("is_tenant_admin", { _user_id: userId, _tenant_id: tenant_id }),
    admin.rpc("has_role", { _user_id: userId, _role: "admin" }),
  ]);
  if (!isTenantAdmin && !isSuper) return json({ error: "Forbidden" }, 403);

  // Insert pending row
  const { data: runRow, error: runErr } = await admin
    .from("report_runs")
    .insert({ tenant_id, type, filters, status: "pending", created_by: userId })
    .select("id")
    .single();
  if (runErr || !runRow) return json({ error: runErr?.message || "Insert failed" }, 500);
  const runId = runRow.id;

  try {
    const tenant = await loadTenant(admin, tenant_id);
    let result: { rows: Record<string, unknown>[]; summary: Record<string, unknown> };
    let title = "";
    if (type === "completion") { result = await buildCompletionReport(admin, tenant_id, filters); title = "Completion Report"; }
    else if (type === "compliance") { result = await buildComplianceReport(admin, tenant_id, filters); title = "Compliance Report"; }
    else { result = await buildEngagementReport(admin, tenant_id, filters); title = "Engagement Report"; }

    const headers = result.rows.length ? Object.keys(result.rows[0]) : [];
    const csv = headers.length ? toCSV(result.rows, headers) : "No data\n";
    const summaryEntries = Object.entries(result.summary).map(([k, v]) => ({
      label: k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      value: typeof v === "object" ? JSON.stringify(v) : String(v),
    }));
    const pdfBytes = buildPdf({
      tenant: { name: tenant.name, brand_color: tenant.brand_color },
      title,
      subtitle: `Generated ${new Date().toUTCString()}`,
      summary: summaryEntries.filter((s) => s.value.length < 80),
      table: {
        head: headers.length ? headers : ["No data"],
        body: result.rows.slice(0, 200).map((r) => headers.map((h) => String(r[h] ?? ""))),
      },
    });

    const basePath = `reports/${tenant_id}/${runId}`;
    const csvPath = `${basePath}.csv`;
    const pdfPath = `${basePath}.pdf`;

    const up1 = await admin.storage.from("tenant-assets").upload(csvPath, new Blob([csv], { type: "text/csv" }), { upsert: true, contentType: "text/csv" });
    const up2 = await admin.storage.from("tenant-assets").upload(pdfPath, new Blob([pdfBytes], { type: "application/pdf" }), { upsert: true, contentType: "application/pdf" });
    if (up1.error || up2.error) throw new Error(up1.error?.message || up2.error?.message);

    await admin.from("report_runs").update({
      status: "ready", summary: result.summary, csv_path: csvPath, pdf_path: pdfPath,
    }).eq("id", runId);

    // Signed URLs (1 hour)
    const [csvSigned, pdfSigned] = await Promise.all([
      admin.storage.from("tenant-assets").createSignedUrl(csvPath, 3600),
      admin.storage.from("tenant-assets").createSignedUrl(pdfPath, 3600),
    ]);

    return json({
      run_id: runId,
      summary: result.summary,
      preview_rows: result.rows.slice(0, 50),
      csv_url: csvSigned.data?.signedUrl,
      pdf_url: pdfSigned.data?.signedUrl,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await admin.from("report_runs").update({ status: "failed", error_message: msg }).eq("id", runId);
    return json({ error: msg }, 500);
  }
});
