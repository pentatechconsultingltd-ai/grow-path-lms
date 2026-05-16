import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { supabase } from "@/integrations/supabase/client";

const COLORS = ["hsl(var(--primary))", "hsl(173 80% 40%)", "hsl(12 76% 61%)", "hsl(45 90% 55%)", "hsl(280 60% 60%)"];

export const CompletionTrendChart = ({ tenantId }: { tenantId: string }) => {
  const [data, setData] = useState<any[]>([]);
  const [cohorts, setCohorts] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: cohortRows } = await supabase
        .from("cohorts").select("id, name").eq("tenant_id", tenantId).is("archived_at", null).limit(5);
      const cohortIds = (cohortRows ?? []).map((c) => c.id);
      const { data: members } = cohortIds.length
        ? await supabase.from("cohort_members").select("user_id, cohort_id").in("cohort_id", cohortIds)
        : { data: [] as any[] };
      const userIds = Array.from(new Set((members ?? []).map((m) => m.user_id)));
      const { data: enrollments } = userIds.length
        ? await supabase.from("enrollments").select("user_id, completed_at").in("user_id", userIds).not("completed_at", "is", null)
        : { data: [] as any[] };

      // 8 weekly buckets ending today
      const now = new Date();
      const weeks: { label: string; ts: number }[] = [];
      for (let i = 7; i >= 0; i--) {
        const d = new Date(now); d.setDate(d.getDate() - i * 7);
        weeks.push({ label: `W${8 - i}`, ts: d.getTime() });
      }

      const rows = weeks.map((w, idx) => {
        const cutoff = w.ts;
        const point: any = { week: w.label };
        for (const c of cohortRows ?? []) {
          const cohortUserIds = (members ?? []).filter((m) => m.cohort_id === c.id).map((m) => m.user_id);
          const completed = (enrollments ?? []).filter(
            (e) => cohortUserIds.includes(e.user_id) && new Date(e.completed_at).getTime() <= cutoff
          ).length;
          const denom = cohortUserIds.length || 1;
          point[c.name] = Math.min(100, Math.round((completed / denom) * 100));
        }
        return point;
      });

      setCohorts(cohortRows ?? []);
      setData(rows);
      setLoading(false);
    })();
  }, [tenantId]);

  const hasData =
    cohorts.length > 0 &&
    data.some((row) => cohorts.some((c) => Number(row[c.name]) > 0));

  return (
    <Card>
      <CardHeader><CardTitle>Completion rate trend</CardTitle></CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : !hasData ? (
          <div className="flex h-64 items-center justify-center rounded-md border border-dashed bg-muted/20 px-6 text-center">
            <p className="text-sm text-muted-foreground">
              No data yet — completion trends will appear once trainees start courses.
            </p>
          </div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="week" className="text-xs" />
                <YAxis domain={[0, 100]} unit="%" className="text-xs" />
                <Tooltip />
                <Legend />
                {cohorts.map((c, i) => (
                  <Line key={c.id} type="monotone" dataKey={c.name} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
