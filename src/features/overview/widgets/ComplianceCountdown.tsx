import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";

interface Item { course: string; deadline: string; days: number; cohort: string; }

export const ComplianceCountdown = ({ tenantId }: { tenantId: string }) => {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: cohorts } = await supabase.from("cohorts").select("id, name").eq("tenant_id", tenantId).is("archived_at", null);
      const cohortIds = (cohorts ?? []).map((c) => c.id);
      const { data: cc } = cohortIds.length
        ? await supabase.from("cohort_courses").select("cohort_id, deadline, courses(title)").in("cohort_id", cohortIds).eq("is_mandatory", true).not("deadline", "is", null)
        : { data: [] as any[] };
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const list: Item[] = (cc ?? [])
        .map((row: any) => {
          const dl = new Date(row.deadline);
          const days = Math.ceil((dl.getTime() - today.getTime()) / 86400000);
          return {
            course: row.courses?.title ?? "Course",
            deadline: row.deadline,
            days,
            cohort: (cohorts ?? []).find((c) => c.id === row.cohort_id)?.name ?? "",
          };
        })
        .filter((i) => i.days >= 0)
        .sort((a, b) => a.days - b.days)
        .slice(0, 6);
      setItems(list);
      setLoading(false);
    })();
  }, [tenantId]);

  const colorFor = (days: number) =>
    days < 7 ? "border-destructive/40 bg-destructive/5"
    : days <= 14 ? "border-amber-500/40 bg-amber-500/5"
    : "border-emerald-500/40 bg-emerald-500/5";

  return (
    <Card>
      <CardHeader><CardTitle>Compliance deadlines</CardTitle></CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-32 w-full" /> : items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">No upcoming compliance deadlines.</p>
        ) : (
          <div className="space-y-2">
            {items.map((i, idx) => (
              <div key={idx} className={`rounded-md border p-3 text-sm ${colorFor(i.days)}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{i.course}</p>
                    <p className="text-xs text-muted-foreground">{i.cohort} · due {new Date(i.deadline).toLocaleDateString()}</p>
                  </div>
                  <span className="text-sm font-semibold">{i.days}d</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
