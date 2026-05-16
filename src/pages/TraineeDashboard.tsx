import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/contexts/TenantContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Award, BookOpen, Calendar, Flame, LogOut } from "@/components/icons";
import { JoinButton } from "@/features/live-classes/JoinButton";
import type { LiveSession } from "@/features/live-classes/types";

interface CourseRow {
  id: string;
  title: string;
  thumbnail_url: string | null;
  short_description: string | null;
  category: string | null;
}

interface AssignedCourse {
  course: CourseRow;
  cohortName: string;
  deadline: string | null;
  isMandatory: boolean;
  progress: number; // 0-100
  enrollmentId: string | null;
}

interface CertRow {
  id: string;
  course_id: string;
  issued_at: string;
  course?: { title: string } | null;
}

const complianceStatus = (deadline: string | null, progress: number) => {
  if (!deadline) return { label: "No deadline", color: "bg-muted text-muted-foreground" };
  if (progress >= 100) return { label: "Completed", color: "bg-green-500/15 text-green-600 dark:text-green-400" };
  const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return { label: `Overdue ${Math.abs(days)}d`, color: "bg-red-500/15 text-red-600 dark:text-red-400" };
  if (days <= 7) return { label: `${days}d left`, color: "bg-amber-500/15 text-amber-600 dark:text-amber-400" };
  return { label: `${days}d left`, color: "bg-green-500/15 text-green-600 dark:text-green-400" };
};

const TraineeDashboard = () => {
  const { user, profile, signOut, userRole, initialising } = useAuth();
  const { tenant, loading: tenantLoading } = useTenant();

  const [assigned, setAssigned] = useState<AssignedCourse[]>([]);
  const [exploreCourses, setExploreCourses] = useState<CourseRow[]>([]);
  const [upcomingSessions, setUpcomingSessions] = useState<LiveSession[]>([]);
  const [certificates, setCertificates] = useState<CertRow[]>([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  const showExplore = !!tenant?.feature_flags?.subscription_library && !tenant?.feature_flags?.live_classes;

  useEffect(() => {
    if (!user || !tenant) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);

      // 1. Cohort memberships -> cohort_courses -> courses
      const { data: memberships } = await supabase
        .from("cohort_members")
        .select("cohort_id, cohorts:cohort_id(id, name, tenant_id)")
        .eq("user_id", user.id);
      const tenantCohorts = (memberships ?? []).filter(
        (m: any) => m.cohorts?.tenant_id === tenant.id,
      );
      const cohortIds = tenantCohorts.map((m: any) => m.cohort_id);

      let assignedRows: AssignedCourse[] = [];
      if (cohortIds.length) {
        const { data: cc } = await supabase
          .from("cohort_courses")
          .select("course_id, deadline, is_mandatory, cohort_id, courses:course_id(id, title, thumbnail_url, short_description, category)")
          .in("cohort_id", cohortIds);

        const courseIds = Array.from(new Set((cc ?? []).map((r: any) => r.course_id)));
        const { data: enrolls } = courseIds.length
          ? await supabase
              .from("enrollments")
              .select("id, course_id")
              .eq("user_id", user.id)
              .in("course_id", courseIds)
          : { data: [] as any[] };

        const enrollmentByCourse = new Map<string, string>();
        (enrolls ?? []).forEach((e: any) => enrollmentByCourse.set(e.course_id, e.id));

        // Compute progress = lessons_completed / total_lessons per course
        const { data: lessonRows } = courseIds.length
          ? await supabase
              .from("lessons")
              .select("id, modules!inner(course_id)")
              .in("modules.course_id", courseIds)
          : { data: [] as any[] };
        const lessonsByCourse = new Map<string, string[]>();
        (lessonRows ?? []).forEach((l: any) => {
          const cid = l.modules?.course_id;
          if (!cid) return;
          const arr = lessonsByCourse.get(cid) ?? [];
          arr.push(l.id);
          lessonsByCourse.set(cid, arr);
        });

        const enrollmentIds = Array.from(enrollmentByCourse.values());
        const { data: progressRows } = enrollmentIds.length
          ? await supabase
              .from("lesson_progress")
              .select("lesson_id, completed, enrollment_id")
              .in("enrollment_id", enrollmentIds)
              .eq("completed", true)
          : { data: [] as any[] };

        const completedByEnrollment = new Map<string, Set<string>>();
        (progressRows ?? []).forEach((p: any) => {
          const set = completedByEnrollment.get(p.enrollment_id) ?? new Set();
          set.add(p.lesson_id);
          completedByEnrollment.set(p.enrollment_id, set);
        });

        const cohortNameById = new Map<string, string>();
        tenantCohorts.forEach((m: any) => cohortNameById.set(m.cohort_id, m.cohorts?.name ?? ""));

        assignedRows = (cc ?? [])
          .filter((r: any) => r.courses)
          .map((r: any) => {
            const total = lessonsByCourse.get(r.course_id)?.length ?? 0;
            const enrId = enrollmentByCourse.get(r.course_id) ?? null;
            const done = enrId ? completedByEnrollment.get(enrId)?.size ?? 0 : 0;
            const progress = total > 0 ? Math.round((done / total) * 100) : 0;
            return {
              course: r.courses,
              cohortName: cohortNameById.get(r.cohort_id) ?? "",
              deadline: r.deadline,
              isMandatory: r.is_mandatory,
              progress,
              enrollmentId: enrId,
            };
          });
      }

      // 2. Upcoming live sessions for this trainee
      const nowIso = new Date().toISOString();
      const { data: attRows } = await supabase
        .from("live_session_attendees")
        .select("session_id, live_sessions:session_id(*)")
        .eq("user_id", user.id);
      const sessions: LiveSession[] = (attRows ?? [])
        .map((r: any) => r.live_sessions)
        .filter((s: any) => s && s.tenant_id === tenant.id)
        .filter((s: LiveSession) => {
          const end = new Date(s.starts_at).getTime() + s.duration_minutes * 60_000;
          return end > Date.now();
        })
        .sort((a: LiveSession, b: LiveSession) => +new Date(a.starts_at) - +new Date(b.starts_at))
        .slice(0, 5);

      // 3. Certificates
      const { data: certs } = await supabase
        .from("certificates")
        .select("id, course_id, issued_at, courses:course_id(title)")
        .eq("user_id", user.id)
        .order("issued_at", { ascending: false })
        .limit(6);

      // 4. Streak (consecutive days with completed lesson, looking back from today)
      const { data: recentProgress } = await supabase
        .from("lesson_progress")
        .select("completed_at")
        .eq("user_id", user.id)
        .eq("completed", true)
        .not("completed_at", "is", null)
        .order("completed_at", { ascending: false })
        .limit(120);
      const dayKeys = new Set<string>();
      (recentProgress ?? []).forEach((p: any) => {
        if (p.completed_at) dayKeys.add(new Date(p.completed_at).toISOString().slice(0, 10));
      });
      let s = 0;
      const cursor = new Date();
      while (true) {
        const key = cursor.toISOString().slice(0, 10);
        if (dayKeys.has(key)) {
          s += 1;
          cursor.setDate(cursor.getDate() - 1);
        } else if (s === 0) {
          cursor.setDate(cursor.getDate() - 1);
          if (!dayKeys.has(cursor.toISOString().slice(0, 10))) break;
        } else break;
        if (s > 365) break;
      }

      // 5. Explore courses (only Subscription Library plan)
      let explore: CourseRow[] = [];
      if (showExplore) {
        const assignedIds = new Set(assignedRows.map((a) => a.course.id));
        const { data: pub } = await supabase
          .from("courses")
          .select("id, title, thumbnail_url, short_description, category")
          .eq("is_published", true)
          .limit(24);
        explore = (pub ?? []).filter((c: any) => !assignedIds.has(c.id));
      }

      if (cancelled) return;
      setAssigned(assignedRows);
      setUpcomingSessions(sessions);
      setCertificates((certs ?? []).map((c: any) => ({ ...c, course: c.courses })));
      setStreak(s);
      setExploreCourses(explore);
      setLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [user, tenant, showExplore]);

  if (initialising || tenantLoading) return null;
  if (!tenant) return <Navigate to="/" replace />;
  // Block non-trainees from this page (they have their own dashboards).
  if (userRole && userRole !== "student") {
    return <Navigate to="/" replace />;
  }

  const firstName = (profile?.full_name ?? "").split(" ")[0] || "there";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            {tenant.logo_url ? (
              <img src={tenant.logo_url} alt={tenant.name} className="h-9 w-auto object-contain" />
            ) : (
              <div className="h-9 w-9 rounded-lg gradient-primary" />
            )}
            <div>
              <p className="text-sm font-semibold">{tenant.name}</p>
              <p className="text-[10px] text-muted-foreground">Trainee portal</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={() => signOut()}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto space-y-8 px-4 py-8">
        {/* Welcome */}
        <section className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Welcome back, {firstName} 👋</h1>
            <p className="text-muted-foreground">Pick up where you left off.</p>
          </div>
          <Card className="w-full md:w-auto">
            <CardContent className="flex items-center gap-3 py-3">
              <Flame className="h-5 w-5 text-orange-500" />
              <div>
                <p className="text-2xl font-bold leading-none">{streak}</p>
                <p className="text-xs text-muted-foreground">day learning streak</p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Assigned courses */}
        <section>
          <h2 className="mb-4 text-xl font-semibold">My courses</h2>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : assigned.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">
              No courses assigned yet. Check back soon.
            </CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {assigned.map((a) => (
                <Card key={a.course.id} className="overflow-hidden">
                  {a.course.thumbnail_url && (
                    <div className="aspect-video w-full overflow-hidden bg-muted">
                      <img src={a.course.thumbnail_url} alt={a.course.title} className="h-full w-full object-cover" />
                    </div>
                  )}
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base leading-tight">{a.course.title}</CardTitle>
                      {a.isMandatory && <Badge variant="secondary">Mandatory</Badge>}
                    </div>
                    <CardDescription className="text-xs">{a.cohortName}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                        <span>Progress</span><span>{a.progress}%</span>
                      </div>
                      <Progress value={a.progress} />
                    </div>
                    <Button asChild className="w-full" size="sm">
                      <Link to={`/course/${a.course.id}/learn`}>
                        <BookOpen className="h-4 w-4" /> {a.progress > 0 ? "Continue" : "Start"}
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Compliance */}
        {assigned.some((a) => a.isMandatory) && (
          <section>
            <h2 className="mb-4 text-xl font-semibold">Compliance tracker</h2>
            <Card>
              <CardContent className="divide-y p-0">
                {assigned.filter((a) => a.isMandatory).map((a) => {
                  const s = complianceStatus(a.deadline, a.progress);
                  return (
                    <div key={a.course.id} className="flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{a.course.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {a.deadline ? `Due ${new Date(a.deadline).toLocaleDateString()}` : "No deadline"}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.color}`}>{s.label}</span>
                        <span className="text-xs text-muted-foreground">{a.progress}%</span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </section>
        )}

        {/* Upcoming live classes */}
        {tenant.feature_flags?.live_classes && (
          <section>
            <h2 className="mb-4 text-xl font-semibold">Upcoming live classes</h2>
            {upcomingSessions.length === 0 ? (
              <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">
                No upcoming sessions.
              </CardContent></Card>
            ) : (
              <div className="grid gap-3">
                {upcomingSessions.map((s) => (
                  <Card key={s.id}>
                    <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div className="flex items-start gap-3">
                        <Calendar className="mt-0.5 h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">{s.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(s.starts_at).toLocaleString(undefined, {
                              weekday: "short", month: "short", day: "numeric",
                              hour: "2-digit", minute: "2-digit",
                            })} · {s.duration_minutes} min
                          </p>
                        </div>
                      </div>
                      <JoinButton session={s} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Certificates */}
        <section>
          <h2 className="mb-4 text-xl font-semibold">Earned certificates</h2>
          {certificates.length === 0 ? (
            <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">
              Complete a course to earn your first certificate.
            </CardContent></Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {certificates.map((c) => (
                <Card key={c.id}>
                  <CardContent className="flex items-center gap-3 py-4">
                    <Award className="h-8 w-8 text-amber-500" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{c.course?.title ?? "Course"}</p>
                      <p className="text-xs text-muted-foreground">
                        Issued {new Date(c.issued_at).toLocaleDateString()}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Explore (Subscription Library only) */}
        {showExplore && exploreCourses.length > 0 && (
          <section>
            <h2 className="mb-4 text-xl font-semibold">Explore all courses</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {exploreCourses.map((c) => (
                <Card key={c.id} className="overflow-hidden">
                  {c.thumbnail_url && (
                    <div className="aspect-video w-full overflow-hidden bg-muted">
                      <img src={c.thumbnail_url} alt={c.title} className="h-full w-full object-cover" />
                    </div>
                  )}
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base leading-tight">{c.title}</CardTitle>
                    {c.short_description && (
                      <CardDescription className="line-clamp-2 text-xs">{c.short_description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <Button asChild variant="outline" size="sm" className="w-full">
                      <Link to={`/courses/${c.id}`}>View course</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        <footer className="pt-8 text-center text-xs text-muted-foreground">
          Powered by <span className="font-medium">GrowPath</span>
        </footer>
      </main>
    </div>
  );
};

export default TraineeDashboard;
