import { useEffect, useState } from "react";
import { OverviewWidgets } from "@/features/overview/OverviewWidgets";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, BookOpen, Award, CheckCircle2, ShieldCheck, ArrowRight, Calendar, AlertTriangle, Info } from "@/components/icons";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { useCorporate as useTenant } from "../context";
import { toTitleCase } from "@/lib/titleCase";

interface Stats {
  trainees: number;
  activeCohorts: number;
  courses: number;
  completionRate: number;
  complianceRate: number;
  seatsUsed: number;
}
interface ActiveCohort { id: string; name: string; department: string | null; member_count: number; completion: number; }
interface DeadlineItem { cohort_id: string; cohort_name: string; course_title: string; deadline: string; }
interface Pending {
  invites: number;
  drafts: number;
  deadlines: DeadlineItem[];
}

const CorporateOverview = () => {
  const { tenant } = useTenant();
  const [stats, setStats] = useState<Stats | null>(null);
  const [activeCohorts, setActiveCohorts] = useState<ActiveCohort[]>([]);
  const [pending, setPending] = useState<Pending>({ invites: 0, drafts: 0, deadlines: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant) return;
    (async () => {
      setLoading(true);
      const today = new Date();
      const todayStr = today.toISOString().slice(0, 10);
      const in14 = new Date(today.getTime() + 14 * 86400000).toISOString().slice(0, 10);

      const [
        { count: traineesCount },
        { data: cohortRows },
        { count: courseCount },
        { data: courseIds },
        { count: pendingInvites },
        { count: draftCourses },
      ] = await Promise.all([
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("tenant_id", tenant.id).eq("role", "student"),
        supabase.from("cohorts").select("id, name, department, start_date, end_date").eq("tenant_id", tenant.id).is("archived_at", null),
        supabase.from("courses").select("id", { count: "exact", head: true }).eq("tenant_id", tenant.id),
        supabase.from("courses").select("id").eq("tenant_id", tenant.id),
        supabase.from("corporate_invitations").select("id", { count: "exact", head: true }).eq("tenant_id", tenant.id).eq("status", "pending"),
        supabase.from("courses").select("id", { count: "exact", head: true }).eq("tenant_id", tenant.id).eq("status", "draft"),
      ]);

      const cIds = (courseIds ?? []).map((c: any) => c.id);
      let total = 0, completed = 0;
      if (cIds.length) {
        const [{ count: t }, { count: c }] = await Promise.all([
          supabase.from("enrollments").select("id", { count: "exact", head: true }).in("course_id", cIds),
          supabase.from("enrollments").select("id", { count: "exact", head: true }).in("course_id", cIds).not("completed_at", "is", null),
        ]);
        total = t ?? 0; completed = c ?? 0;
      }

      const active = (cohortRows ?? []).filter((c: any) => c.start_date <= todayStr && c.end_date >= todayStr);
      const activeIds = active.map((c: any) => c.id);

      // cohort members + cohort_courses for completion + compliance
      const [{ data: allMembers }, { data: allCohortCourses }] = await Promise.all([
        activeIds.length
          ? supabase.from("cohort_members").select("cohort_id, user_id").in("cohort_id", activeIds)
          : Promise.resolve({ data: [] as any[] }),
        supabase.from("cohort_courses")
          .select("cohort_id, course_id, is_mandatory, deadline, courses(title)")
          .in("cohort_id", (cohortRows ?? []).map((c: any) => c.id)),
      ]);

      const memberMap = new Map<string, string[]>();
      (allMembers ?? []).forEach((m: any) => {
        memberMap.set(m.cohort_id, [...(memberMap.get(m.cohort_id) ?? []), m.user_id]);
      });

      // per-cohort completion %
      const cohortCompletions = new Map<string, number>();
      for (const cid of activeIds) {
        const userIds = memberMap.get(cid) ?? [];
        const courseIdsC = (allCohortCourses ?? []).filter((cc: any) => cc.cohort_id === cid).map((cc: any) => cc.course_id);
        if (!userIds.length || !courseIdsC.length) { cohortCompletions.set(cid, 0); continue; }
        const expected = userIds.length * courseIdsC.length;
        const { count: doneCount } = await supabase
          .from("enrollments")
          .select("id", { count: "exact", head: true })
          .in("user_id", userIds).in("course_id", courseIdsC).not("completed_at", "is", null);
        cohortCompletions.set(cid, expected ? Math.round(((doneCount ?? 0) / expected) * 100) : 0);
      }

      // compliance: % of trainees who completed every mandatory cohort course on/before deadline
      const mandatory = (allCohortCourses ?? []).filter((cc: any) => cc.is_mandatory);
      let complianceRate = 100;
      if (mandatory.length && (allMembers ?? []).length) {
        // map cohort -> mandatory course ids w/ deadlines
        const mandByCohort = new Map<string, { course_id: string; deadline: string | null }[]>();
        mandatory.forEach((m: any) => {
          mandByCohort.set(m.cohort_id, [...(mandByCohort.get(m.cohort_id) ?? []), { course_id: m.course_id, deadline: m.deadline }]);
        });
        const allUserIds = Array.from(new Set((allMembers ?? []).map((m: any) => m.user_id)));
        const { data: enrollDone } = await supabase
          .from("enrollments")
          .select("user_id, course_id, completed_at")
          .in("user_id", allUserIds)
          .not("completed_at", "is", null);
        const doneSet = new Set((enrollDone ?? []).map((e: any) => `${e.user_id}|${e.course_id}|${e.completed_at}`));
        const doneLookup = new Map<string, string>();
        (enrollDone ?? []).forEach((e: any) => doneLookup.set(`${e.user_id}|${e.course_id}`, e.completed_at));

        let compliantTrainees = 0;
        for (const uid of allUserIds) {
          const userCohorts = (allMembers ?? []).filter((m: any) => m.user_id === uid).map((m: any) => m.cohort_id);
          const required = userCohorts.flatMap((cid: string) => mandByCohort.get(cid) ?? []);
          if (!required.length) { compliantTrainees++; continue; }
          const ok = required.every((r) => {
            const completedAt = doneLookup.get(`${uid}|${r.course_id}`);
            if (!completedAt) return false;
            if (!r.deadline) return true;
            return completedAt.slice(0, 10) <= r.deadline;
          });
          if (ok) compliantTrainees++;
        }
        complianceRate = Math.round((compliantTrainees / allUserIds.length) * 100);
        void doneSet;
      }

      // upcoming mandatory deadlines (next 14 days)
      const upcoming: DeadlineItem[] = (allCohortCourses ?? [])
        .filter((cc: any) => cc.is_mandatory && cc.deadline && cc.deadline >= todayStr && cc.deadline <= in14)
        .map((cc: any) => ({
          cohort_id: cc.cohort_id,
          cohort_name: (cohortRows ?? []).find((c: any) => c.id === cc.cohort_id)?.name ?? "Cohort",
          course_title: cc.courses?.title ?? "Course",
          deadline: cc.deadline,
        }))
        .slice(0, 5);

      setStats({
        trainees: traineesCount ?? 0,
        activeCohorts: active.length,
        courses: courseCount ?? 0,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        complianceRate,
        seatsUsed: traineesCount ?? 0,
      });
      setActiveCohorts(active.map((c: any) => ({
        id: c.id, name: c.name, department: c.department,
        member_count: (memberMap.get(c.id) ?? []).length,
        completion: cohortCompletions.get(c.id) ?? 0,
      })));
      setPending({ invites: pendingInvites ?? 0, drafts: draftCourses ?? 0, deadlines: upcoming });
      setLoading(false);
    })();
  }, [tenant]);

  const seatLimit = tenant?.seat_limit ?? 0;
  const seatPct = seatLimit > 0 ? Math.min(100, Math.round(((stats?.seatsUsed ?? 0) / seatLimit) * 100)) : 0;
  const seatColor = seatPct >= 100 ? "bg-destructive" : seatPct >= 90 ? "bg-amber-500" : "bg-primary";

  const cards = [
    { label: "Total trainees", value: stats?.trainees, icon: Users, empty: "Invite first trainee", to: "/corporate/trainees", tip: "Active learners with the trainee role in this workspace." },
    { label: "Active cohorts", value: stats?.activeCohorts, icon: Users, empty: "Create cohort", to: "/corporate/cohorts", tip: "Cohorts whose start date has passed and end date has not." },
    { label: "Courses", value: stats?.courses, icon: BookOpen, empty: "Browse catalog", to: "/corporate/courses", tip: "Courses owned by your workspace, including drafts." },
    { label: "Completion rate", value: stats ? `${stats.completionRate}%` : null, icon: CheckCircle2, suffix: true, tip: "Share of all enrollments in your courses that have been completed." },
    { label: "Compliance rate", value: stats ? `${stats.complianceRate}%` : null, icon: ShieldCheck, suffix: true, tip: "Share of trainees who finished every mandatory cohort course on or before its deadline." },
  ];

  // Onboarding checklist — first-run guidance, hides itself once everything is done
  const checklist = [
    { label: "Invite your first trainee", done: (stats?.trainees ?? 0) > 0, to: "/corporate/trainees" },
    { label: "Create your first cohort", done: (stats?.activeCohorts ?? 0) > 0 || activeCohorts.length > 0, to: "/corporate/cohorts" },
    { label: "Add a course to a cohort", done: (stats?.courses ?? 0) > 0, to: "/corporate/courses" },
    { label: "Brand your workspace", done: !!(tenant?.brand_color || tenant?.logo_url), to: "/corporate/settings" },
  ];
  const showChecklist = !loading && checklist.some((s) => !s.done);

  const pendingTotal = pending.invites + pending.drafts + pending.deadlines.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tenant?.name} Overview</h1>
        <p className="text-sm text-muted-foreground">Tenant-scoped metrics for {tenant?.slug}.cloudproject.click</p>
      </div>

      <TooltipProvider delayDuration={150}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {cards.map((c) => (
            <Card key={c.label}>
              <CardContent className="p-5">
                <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                  <c.icon className="h-3.5 w-3.5" /> <span className="flex-1">{c.label}</span>
                  {c.tip && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button type="button" aria-label={`About ${c.label}`} className="text-muted-foreground/70 hover:text-foreground">
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-[220px] text-xs leading-snug">{c.tip}</TooltipContent>
                    </Tooltip>
                  )}
                </div>
                {loading || c.value == null ? (
                  <Skeleton className="h-8 w-20" />
                ) : c.value === 0 && c.to ? (
                  <Link to={c.to} className="text-sm font-medium text-primary hover:underline">{c.empty} →</Link>
                ) : (
                  <p className="text-2xl font-bold">{c.value}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </TooltipProvider>

      {showChecklist && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-primary" /> Get started
            </CardTitle>
            <p className="text-xs text-muted-foreground">A few quick steps to set up your workspace.</p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {checklist.map((s) => (
                <li key={s.label}>
                  <Link
                    to={s.to}
                    className={`flex items-center justify-between rounded-md border p-3 text-sm hover:bg-muted ${s.done ? "opacity-60" : ""}`}
                  >
                    <span className="flex items-center gap-3">
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${s.done ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30"}`}>
                        {s.done && <CheckCircle2 className="h-3 w-3" />}
                      </span>
                      <span className={s.done ? "line-through" : "font-medium"}>{s.label}</span>
                    </span>
                    {!s.done && <ArrowRight className="h-4 w-4 text-muted-foreground" />}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Cohort progress</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">{[1,2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
            ) : activeCohorts.length === 0 ? (
              <div className="py-8 text-center text-sm">
                <p className="text-muted-foreground mb-3">No active cohorts.</p>
                <Button asChild size="sm"><Link to="/corporate/cohorts">Create cohort</Link></Button>
              </div>
            ) : (
              <div className="space-y-4">
                {activeCohorts.map((c) => (
                  <div key={c.id}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <Link to={`/corporate/cohorts/${c.id}`} className="font-medium hover:underline">{toTitleCase(c.name)}</Link>
                      <span className="text-muted-foreground">{c.member_count} trainees · {c.completion}%</span>
                    </div>
                    {c.department && <p className="mb-1 text-xs text-muted-foreground">{toTitleCase(c.department)}</p>}
                    <Progress value={c.completion} className="h-2" />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Pending actions</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">{[1,2,3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : pendingTotal === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">All caught up.</p>
            ) : (
              <div className="space-y-2">
                {pending.invites > 0 && (
                  <Link to="/corporate/trainees" className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-muted">
                    <span><Badge variant="secondary" className="mr-2">{pending.invites}</Badge>pending trainee invitations</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                )}
                {pending.drafts > 0 && (
                  <Link to="/corporate/courses" className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-muted">
                    <span><Badge variant="secondary" className="mr-2">{pending.drafts}</Badge>courses in draft</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                )}
                {pending.deadlines.map((d, i) => (
                  <Link key={i} to={`/corporate/cohorts/${d.cohort_id}`} className="flex items-center justify-between rounded-md border border-amber-200 bg-amber-50 p-3 text-sm hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/20">
                    <span className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <span><span className="font-medium">{d.course_title}</span> · {toTitleCase(d.cohort_name)} due {new Date(d.deadline).toLocaleDateString()}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Award className="h-4 w-4" /> Seat usage</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Skeleton className="h-6 w-full" /> : (
            <>
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium">{stats?.seatsUsed ?? 0} of {seatLimit} seats used</span>
                {seatPct >= 100 && <Button size="sm" variant="destructive">Upgrade seats</Button>}
                {seatPct >= 90 && seatPct < 100 && <span className="text-xs text-amber-600">Approaching limit</span>}
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className={`h-full transition-all ${seatColor}`} style={{ width: `${seatPct}%` }} />
              </div>
              <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" /> Server-enforced via database trigger.
              </p>
            </>
          )}
        </CardContent>
      </Card>
      {tenant && <OverviewWidgets tenantId={tenant.id} orgType="corporate" basePath="/corporate" />}
    </div>
  );
};

export default CorporateOverview;
