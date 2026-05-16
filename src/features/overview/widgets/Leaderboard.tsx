import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";

interface Row { user_id: string; name: string; score: number; rank: number; }

export const Leaderboard = ({ tenantId }: { tenantId: string }) => {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: cohorts } = await supabase.from("cohorts").select("id").eq("tenant_id", tenantId).is("archived_at", null);
      const cohortIds = (cohorts ?? []).map((c) => c.id);
      const { data: members } = cohortIds.length
        ? await supabase.from("cohort_members").select("user_id, cohort_id").in("cohort_id", cohortIds)
        : { data: [] as any[] };
      const { data: cc } = cohortIds.length
        ? await supabase.from("cohort_courses").select("cohort_id, course_id").in("cohort_id", cohortIds)
        : { data: [] as any[] };
      const userIds = Array.from(new Set((members ?? []).map((m) => m.user_id)));
      const { data: ens } = userIds.length
        ? await supabase.from("enrollments").select("user_id, course_id, completed_at").in("user_id", userIds)
        : { data: [] as any[] };
      const { data: profs } = userIds.length
        ? await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds)
        : { data: [] as any[] };

      const ccMap = new Map<string, string[]>();
      (cc ?? []).forEach((r) => ccMap.set(r.cohort_id, [...(ccMap.get(r.cohort_id) ?? []), r.course_id]));
      const userCourseMap = new Map<string, Set<string>>();
      (members ?? []).forEach((m) => {
        const set = userCourseMap.get(m.user_id) ?? new Set<string>();
        (ccMap.get(m.cohort_id) ?? []).forEach((cid) => set.add(cid));
        userCourseMap.set(m.user_id, set);
      });
      const completedMap = new Map<string, Set<string>>();
      (ens ?? []).filter((e) => e.completed_at).forEach((e) => {
        const set = completedMap.get(e.user_id) ?? new Set<string>();
        set.add(e.course_id); completedMap.set(e.user_id, set);
      });
      const profMap = new Map((profs ?? []).map((p) => [p.user_id, p.full_name]));

      const scored = userIds.map((uid) => {
        const required = userCourseMap.get(uid) ?? new Set();
        const done = completedMap.get(uid) ?? new Set();
        const score = required.size ? Math.round(([...done].filter((c) => required.has(c)).length / required.size) * 100) : 0;
        return { user_id: uid, name: profMap.get(uid) ?? "Trainee", score };
      }).sort((a, b) => b.score - a.score).slice(0, 5).map((r, i) => ({ ...r, rank: i + 1 }));

      setRows(scored);
      setLoading(false);
    })();
  }, [tenantId]);

  const initials = (n: string) => n.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Trophy className="h-4 w-4" /> Leaderboard</CardTitle></CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-40 w-full" /> : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">No trainees yet.</p>
        ) : (
          <div className="space-y-2">
            {rows.map((r) => (
              <div key={r.user_id} className="flex items-center gap-3 rounded-md p-2 hover:bg-muted">
                <Badge variant={r.rank === 1 ? "default" : "secondary"} className="w-6 justify-center">{r.rank}</Badge>
                <Avatar className="h-8 w-8"><AvatarFallback>{initials(r.name)}</AvatarFallback></Avatar>
                <span className="flex-1 text-sm font-medium truncate">{r.name}</span>
                <span className="text-sm font-semibold">{r.score}%</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
