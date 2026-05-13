import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, BookOpen, Award, CheckCircle2, ShieldCheck, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/contexts/TenantContext";

interface Stats {
  trainees: number;
  activeCohorts: number;
  courses: number;
  completionRate: number;
  complianceRate: number;
  seatsUsed: number;
}

interface ActiveCohort { id: string; name: string; department: string | null; member_count: number; completion: number; }
interface Pending { invites: number; drafts: number; }

const TenantAdminDashboard = () => {
  const { tenant } = useTenant();
  const [stats, setStats] = useState<Stats | null>(null);
  const [activeCohorts, setActiveCohorts] = useState<ActiveCohort[]>([]);
  const [pending, setPending] = useState<Pending>({ invites: 0, drafts: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant) return;
    (async () => {
      setLoading(true);
      const today = new Date().toISOString().slice(0, 10);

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

      const active = (cohortRows ?? []).filter((c: any) => c.start_date <= today && c.end_date >= today);
      const activeIds = active.map((c: any) => c.id);
      const memMap = new Map<string, number>();
      if (activeIds.length) {
        const { data: members } = await supabase.from("cohort_members").select("cohort_id").in("cohort_id", activeIds);
        (members ?? []).forEach((m: any) => memMap.set(m.cohort_id, (memMap.get(m.cohort_id) ?? 0) + 1));
      }

      setStats({
        trainees: traineesCount ?? 0,
        activeCohorts: active.length,
        courses: courseCount ?? 0,
        completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        complianceRate: 100,
        seatsUsed: traineesCount ?? 0,
      });
      setActiveCohorts(active.map((c: any) => ({
        id: c.id, name: c.name, department: c.department,
        member_count: memMap.get(c.id) ?? 0,
        completion: 0,
      })));
      setPending({ invites: pendingInvites ?? 0, drafts: draftCourses ?? 0 });
      setLoading(false);
    })();
  }, [tenant]);

  const seatLimit = tenant?.seat_limit ?? 0;
  const seatPct = seatLimit > 0 ? Math.min(100, Math.round(((stats?.seatsUsed ?? 0) / seatLimit) * 100)) : 0;
  const seatColor = seatPct >= 100 ? "bg-destructive" : seatPct >= 90 ? "bg-amber-500" : "bg-primary";

  const cards = [
    { label: "Total trainees", value: stats?.trainees, icon: Users },
    { label: "Active cohorts", value: stats?.activeCohorts, icon: Users },
    { label: "Courses", value: stats?.courses, icon: BookOpen },
    { label: "Completion rate", value: stats ? `${stats.completionRate}%` : null, icon: CheckCircle2 },
    { label: "Compliance rate", value: stats ? `${stats.complianceRate}%` : null, icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tenant?.name} Overview</h1>
        <p className="text-sm text-muted-foreground">Tenant-scoped metrics for {tenant?.slug}.cloudproject.click</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="p-5">
              <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                <c.icon className="h-3.5 w-3.5" /> {c.label}
              </div>
              {loading || c.value == null ? <Skeleton className="h-8 w-20" /> : <p className="text-2xl font-bold">{c.value}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Cohort progress</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">{[1,2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
            ) : activeCohorts.length === 0 ? (
              <div className="py-8 text-center text-sm">
                <p className="text-muted-foreground mb-3">No active cohorts.</p>
                <Button asChild size="sm"><Link to="/tenant/cohorts">Create cohort</Link></Button>
              </div>
            ) : (
              <div className="space-y-4">
                {activeCohorts.map((c) => (
                  <div key={c.id}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <Link to={`/tenant/cohorts/${c.id}`} className="font-medium hover:underline">{c.name}</Link>
                      <span className="text-muted-foreground">{c.member_count} trainees · {c.completion}%</span>
                    </div>
                    {c.department && <p className="mb-1 text-xs text-muted-foreground">{c.department}</p>}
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
            ) : pending.invites === 0 && pending.drafts === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">All caught up.</p>
            ) : (
              <div className="space-y-2">
                {pending.invites > 0 && (
                  <Link to="/tenant/trainees" className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-muted">
                    <span><Badge variant="secondary" className="mr-2">{pending.invites}</Badge>pending trainee invitations</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                )}
                {pending.drafts > 0 && (
                  <Link to="/tenant/courses" className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-muted">
                    <span><Badge variant="secondary" className="mr-2">{pending.drafts}</Badge>courses in draft</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                )}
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
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className={`h-full transition-all ${seatColor}`} style={{ width: `${seatPct}%` }} />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TenantAdminDashboard;
