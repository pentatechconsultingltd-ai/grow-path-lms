import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, BookOpen, GraduationCap, Award } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/contexts/TenantContext";
import { PageLoading } from "@/components/ui/skeletons";

interface Stats {
  students: number;
  instructors: number;
  courses: number;
  completions: number;
}

const TenantAdminDashboard = () => {
  const { tenant } = useTenant();
  const [stats, setStats] = useState<Stats>({ students: 0, instructors: 0, courses: 0, completions: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant) return;
    (async () => {
      const [studRes, instRes, courseRes, courseIdsRes] = await Promise.all([
        supabase.from("user_roles").select("user_id", { count: "exact", head: true })
          .eq("tenant_id", tenant.id).eq("role", "student"),
        supabase.from("user_roles").select("user_id", { count: "exact", head: true })
          .eq("tenant_id", tenant.id).eq("role", "instructor"),
        supabase.from("courses").select("id", { count: "exact", head: true }).eq("tenant_id", tenant.id),
        supabase.from("courses").select("id").eq("tenant_id", tenant.id),
      ]);
      let completions = 0;
      const ids = (courseIdsRes.data ?? []).map((c) => c.id);
      if (ids.length > 0) {
        const { count } = await supabase.from("enrollments")
          .select("id", { count: "exact", head: true })
          .in("course_id", ids)
          .not("completed_at", "is", null);
        completions = count ?? 0;
      }
      setStats({
        students: studRes.count ?? 0,
        instructors: instRes.count ?? 0,
        courses: courseRes.count ?? 0,
        completions,
      });
      setLoading(false);
    })();
  }, [tenant]);

  if (loading) return <PageLoading />;

  const cards = [
    { label: "Students",    value: stats.students,    icon: Users,         color: "text-blue-600 bg-blue-100" },
    { label: "Instructors", value: stats.instructors, icon: GraduationCap, color: "text-purple-600 bg-purple-100" },
    { label: "Courses",     value: stats.courses,     icon: BookOpen,      color: "text-emerald-600 bg-emerald-100" },
    { label: "Completions", value: stats.completions, icon: Award,         color: "text-amber-600 bg-amber-100" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tenant?.name} Overview</h1>
        <p className="text-sm text-muted-foreground">Workspace metrics scoped to your tenant.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="flex items-center gap-4 p-5">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${c.color}`}>
                <c.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">{c.label}</p>
                <p className="text-2xl font-bold">{c.value.toLocaleString()}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Welcome</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          This dashboard only shows data for <strong>{tenant?.name}</strong>. Use the sidebar to manage
          your users, courses, and view tenant-scoped reports.
        </CardContent>
      </Card>
    </div>
  );
};

export default TenantAdminDashboard;
