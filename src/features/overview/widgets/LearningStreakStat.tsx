import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame } from "@/components/icons";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

export const LearningStreakStat = ({ tenantId }: { tenantId: string }) => {
  const [count, setCount] = useState(0);
  const [list, setList] = useState<{ name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: roles } = await supabase.from("user_roles").select("user_id").eq("tenant_id", tenantId).eq("role", "student");
      const userIds = (roles ?? []).map((r) => r.user_id);
      if (!userIds.length) { setCount(0); setList([]); setLoading(false); return; }

      const sevenAgo = new Date(); sevenAgo.setDate(sevenAgo.getDate() - 7);
      const { data: progress } = await supabase
        .from("lesson_progress").select("user_id, created_at").in("user_id", userIds).gte("created_at", sevenAgo.toISOString());

      const byUser = new Map<string, Set<string>>();
      (progress ?? []).forEach((p) => {
        const day = p.created_at.slice(0, 10);
        const set = byUser.get(p.user_id) ?? new Set<string>();
        set.add(day); byUser.set(p.user_id, set);
      });
      const streakUsers = [...byUser.entries()].filter(([, days]) => days.size >= 7).map(([uid]) => uid);
      setCount(streakUsers.length);
      const { data: profs } = streakUsers.length
        ? await supabase.from("profiles").select("user_id, full_name").in("user_id", streakUsers)
        : { data: [] as any[] };
      setList((profs ?? []).map((p) => ({ name: p.full_name ?? "Trainee" })));
      setLoading(false);
    })();
  }, [tenantId]);

  return (
    <Dialog>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Flame className="h-4 w-4 text-orange-500" /> 7-day learning streaks</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Skeleton className="h-12 w-24" /> : (
            <DialogTrigger asChild>
              <button className="text-3xl font-bold hover:underline">{count}</button>
            </DialogTrigger>
          )}
          <p className="text-xs text-muted-foreground mt-1">Trainees active every day this week.</p>
        </CardContent>
      </Card>
      <DialogContent>
        <DialogHeader><DialogTitle>Trainees on a 7-day streak</DialogTitle></DialogHeader>
        {list.length === 0 ? <p className="text-sm text-muted-foreground">Nobody yet.</p> : (
          <ul className="divide-y">{list.map((u, i) => <li key={i} className="py-2 text-sm">{u.name}</li>)}</ul>
        )}
      </DialogContent>
    </Dialog>
  );
};
