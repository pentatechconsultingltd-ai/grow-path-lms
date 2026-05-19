import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Calendar as CalIcon, List as ListIcon, Pencil, Trash2 } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { SessionFormDialog } from "./SessionFormDialog";
import { SessionDetailDialog } from "./SessionDetailDialog";
import { JoinButton } from "./JoinButton";
import { expandOccurrences } from "./lib/recurrence";
import type { LiveSession, LiveClassesScope } from "./types";

export function LiveClassesPage({ scope }: { scope: LiveClassesScope }) {
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<LiveSession | null>(null);
  const [detail, setDetail] = useState<LiveSession | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("live_sessions")
      .select("*")
      .eq("tenant_id", scope.tenantId)
      .order("starts_at", { ascending: true });
    if (error) toast.error(error.message);
    setSessions((data ?? []) as unknown as LiveSession[]);
    setLoading(false);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [scope.tenantId]);

  const upcoming = useMemo(() => sessions.filter((s) =>
    new Date(s.starts_at).getTime() + s.duration_minutes * 60_000 > Date.now()
  ), [sessions]);
  const past = useMemo(() => sessions.filter((s) =>
    new Date(s.starts_at).getTime() + s.duration_minutes * 60_000 <= Date.now()
  ), [sessions]);

  const remove = async (id: string) => {
    if (!confirm("Delete this session?")) return;
    const { error } = await supabase.from("live_sessions").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deleted"); load(); }
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Live Classes</h1>
          <p className="text-sm text-muted-foreground">Schedule live sessions, assign trainees and track attendance.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-md border p-0.5 flex">
            <Button size="sm" variant={view === "list" ? "secondary" : "ghost"} onClick={() => setView("list")}><ListIcon className="h-4 w-4" /> List</Button>
            <Button size="sm" variant={view === "calendar" ? "secondary" : "ghost"} onClick={() => setView("calendar")}><CalIcon className="h-4 w-4" /> Week</Button>
          </div>
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" /> New session</Button>
        </div>
      </header>

      {loading ? (
        <Card className="p-6 text-sm text-muted-foreground">Loading sessions…</Card>
      ) : sessions.length === 0 && scope.emptyHelp ? (
        <>{scope.emptyHelp}</>
      ) : view === "list" ? (
        <ListSection
          title="Upcoming"
          sessions={upcoming}
          onOpen={setDetail}
          onEdit={(s) => { setEditing(s); setFormOpen(true); }}
          onDelete={remove}
        />
      ) : (
        <WeeklyCalendar sessions={sessions} onOpen={setDetail} />
      )}
      {view === "list" && sessions.length > 0 && (
        <ListSection title="Past" sessions={past} onOpen={setDetail} onEdit={(s) => { setEditing(s); setFormOpen(true); }} onDelete={remove} muted />
      )}

      <SessionFormDialog
        open={formOpen} onOpenChange={setFormOpen}
        tenantId={scope.tenantId} session={editing} onSaved={load}
      />
      <SessionDetailDialog
        open={!!detail} onOpenChange={(o) => !o && setDetail(null)}
        session={detail} tenantId={scope.tenantId}
      />
    </div>
  );
}

function ListSection({
  title, sessions, onOpen, onEdit, onDelete, muted,
}: {
  title: string; sessions: LiveSession[];
  onOpen: (s: LiveSession) => void;
  onEdit: (s: LiveSession) => void;
  onDelete: (id: string) => void;
  muted?: boolean;
}) {
  if (!sessions.length) {
    return <Card className="p-6 text-sm text-muted-foreground">No {title.toLowerCase()} sessions.</Card>;
  }
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      <Card className="divide-y">
        {sessions.map((s) => (
          <div key={s.id} className={`flex flex-wrap items-center gap-3 p-3 ${muted ? "opacity-80" : ""}`}>
            <button onClick={() => onOpen(s)} className="flex-1 text-left">
              <div className="font-medium">{s.title}</div>
              <div className="text-xs text-muted-foreground">
                {new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }).format(new Date(s.starts_at))} EAT · {s.duration_minutes}m
              </div>
            </button>
            <Badge variant="outline" className="text-[10px]">{s.provider}</Badge>
            {s.recurrence?.kind !== "none" && <Badge variant="secondary" className="text-[10px]">repeats</Badge>}
            <JoinButton session={s} />
            <Button size="icon" variant="ghost" onClick={() => onEdit(s)}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => onDelete(s.id)}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </Card>
    </div>
  );
}

function WeeklyCalendar({ sessions, onOpen }: { sessions: LiveSession[]; onOpen: (s: LiveSession) => void }) {
  // Show current week (Mon..Sun) in EAT
  const now = new Date();
  const weekStart = new Date(now);
  const day = (weekStart.getDay() + 6) % 7; // Mon = 0
  weekStart.setDate(weekStart.getDate() - day);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  // Map each session to occurrence dates in this window
  const occByDay: Record<number, { session: LiveSession; date: Date }[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  sessions.forEach((s) => {
    const occs = expandOccurrences(s, weekStart, weekEnd);
    occs.forEach((d) => {
      const idx = (d.getDay() + 6) % 7;
      occByDay[idx].push({ session: s, date: d });
    });
  });

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
      {days.map((label, i) => {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + i);
        return (
          <Card key={label} className="min-h-[160px] p-2">
            <div className="mb-2 text-xs font-semibold">
              {label} <span className="text-muted-foreground">{date.getDate()}</span>
            </div>
            <div className="space-y-1.5">
              {occByDay[i].sort((a, b) => +a.date - +b.date).map(({ session, date }, idx) => (
                <button key={session.id + idx} onClick={() => onOpen(session)}
                  className="block w-full rounded-md border bg-primary/5 p-1.5 text-left text-xs hover:bg-primary/10">
                  <div className="font-medium truncate">{session.title}</div>
                  <div className="text-muted-foreground">
                    {new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", hour: "2-digit", minute: "2-digit" }).format(date)}
                  </div>
                </button>
              ))}
              {occByDay[i].length === 0 && <div className="text-[11px] text-muted-foreground"> </div>}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
