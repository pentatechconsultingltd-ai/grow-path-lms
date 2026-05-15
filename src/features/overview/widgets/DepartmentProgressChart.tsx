import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { supabase } from "@/integrations/supabase/client";

export const DepartmentProgressChart = ({ tenantId }: { tenantId: string }) => {
  const [data, setData] = useState<{ name: string; completion: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: cohorts } = await supabase
        .from("cohorts").select("id, department").eq("tenant_id", tenantId).is("archived_at", null);
      const byDept: Record<string, { users: Set<string>; completed: number; total: number }> = {};
      const cohortIds = (cohorts ?? []).map((c) => c.id);
      const { data: members } = cohortIds.length
        ? await supabase.from("cohort_members").select("user_id, cohort_id").in("cohort_id", cohortIds)
        : { data: [] as any[] };
      const { data: cohortCourses } = cohortIds.length
        ? await supabase.from("cohort_courses").select("cohort_id, course_id").in("cohort_id", cohortIds)
        : { data: [] as any[] };

      const allUsers = Array.from(new Set((members ?? []).map((m) => m.user_id)));
      const allCourses = Array.from(new Set((cohortCourses ?? []).map((c) => c.course_id)));
      const { data: ens } = allUsers.length && allCourses.length
        ? await supabase.from("enrollments").select("user_id, course_id, completed_at").in("user_id", allUsers).in("course_id", allCourses)
        : { data: [] as any[] };
      const completedSet = new Set((ens ?? []).filter((e) => e.completed_at).map((e) => `${e.user_id}|${e.course_id}`));

      for (const c of cohorts ?? []) {
        const dept = c.department ?? "Unassigned";
        const cohortUsers = (members ?? []).filter((m) => m.cohort_id === c.id).map((m) => m.user_id);
        const cohortCourseIds = (cohortCourses ?? []).filter((cc) => cc.cohort_id === c.id).map((cc) => cc.course_id);
        if (!byDept[dept]) byDept[dept] = { users: new Set(), completed: 0, total: 0 };
        cohortUsers.forEach((u) => byDept[dept].users.add(u));
        for (const u of cohortUsers) {
          for (const cid of cohortCourseIds) {
            byDept[dept].total++;
            if (completedSet.has(`${u}|${cid}`)) byDept[dept].completed++;
          }
        }
      }

      setData(Object.entries(byDept).map(([name, v]) => ({
        name, completion: v.total ? Math.round((v.completed / v.total) * 100) : 0,
      })));
      setLoading(false);
    })();
  }, [tenantId]);

  return (
    <Card>
      <CardHeader><CardTitle>Department progress</CardTitle></CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-64 w-full" /> : data.length === 0 ? (
          <p className="text-sm text-muted-foreground py-12 text-center">No department data yet.</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis domain={[0, 100]} unit="%" className="text-xs" />
                <Tooltip />
                <Bar dataKey="completion" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
