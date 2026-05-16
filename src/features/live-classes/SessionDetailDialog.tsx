import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Calendar as CalIcon, Mail } from "@/components/icons";
import { JoinButton } from "./JoinButton";
import { downloadIcs } from "./lib/ics";
import type { LiveSession, LiveAttendee } from "./types";

interface Props {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  session: LiveSession | null;
  tenantId: string;
}

interface Trainee { user_id: string; full_name: string | null; email?: string | null }

export function SessionDetailDialog({ open, onOpenChange, session, tenantId }: Props) {
  const [attendees, setAttendees] = useState<(LiveAttendee & { profile?: Trainee })[]>([]);
  const [trainees, setTrainees] = useState<Trainee[]>([]);
  const [cohorts, setCohorts] = useState<{ id: string; name: string }[]>([]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);

  const ended = session ? new Date() > new Date(new Date(session.starts_at).getTime() + session.duration_minutes * 60_000) : false;

  const load = async () => {
    if (!session) return;
    const [{ data: a }, { data: t }, { data: c }] = await Promise.all([
      supabase.from("live_session_attendees").select("*").eq("session_id", session.id),
      supabase.from("profiles").select("user_id, full_name").eq("tenant_id", tenantId).limit(500),
      supabase.from("cohorts").select("id, name").eq("tenant_id", tenantId).is("archived_at", null),
    ]);
    const profilesById = new Map((t ?? []).map((p) => [p.user_id, p]));
    setAttendees((a ?? []).map((x) => ({ ...x, profile: profilesById.get(x.user_id) })) as any);
    setTrainees(t ?? []);
    setCohorts(c ?? []);
  };
  useEffect(() => { if (open) load(); /* eslint-disable-next-line */ }, [open, session?.id]);

  if (!session) return null;

  const assignedIds = new Set(attendees.map((a) => a.user_id));
  const filtered = trainees.filter((t) =>
    !assignedIds.has(t.user_id) &&
    (t.full_name ?? "").toLowerCase().includes(search.toLowerCase())
  ).slice(0, 30);

  const addTrainee = async (userId: string) => {
    const { error } = await supabase.from("live_session_attendees").insert({
      session_id: session.id, user_id: userId, source: "direct",
    });
    if (error) toast.error(error.message); else { toast.success("Added"); load(); }
  };

  const addCohort = async (cohortId: string) => {
    const { data: members } = await supabase.from("cohort_members").select("user_id").eq("cohort_id", cohortId);
    if (!members?.length) { toast.info("Cohort has no members"); return; }
    const rows = members
      .filter((m) => !assignedIds.has(m.user_id))
      .map((m) => ({ session_id: session.id, user_id: m.user_id, source: "cohort" as const, cohort_id: cohortId }));
    if (!rows.length) { toast.info("All cohort members already assigned"); return; }
    const { error } = await supabase.from("live_session_attendees").insert(rows);
    if (error) toast.error(error.message); else { toast.success(`Added ${rows.length} from cohort`); load(); }
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("live_session_attendees").delete().eq("id", id);
    if (error) toast.error(error.message); else load();
  };

  const setAttendance = async (id: string, value: boolean) => {
    const { error } = await supabase.from("live_session_attendees")
      .update({ attended: value, marked_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error(error.message); else load();
  };

  const sendInvites = async () => {
    setBusy(true);
    const ids = attendees.map((a) => a.user_id);
    const { error } = await supabase.functions.invoke("notify-live-session", {
      body: { session_id: session.id, attendee_user_ids: ids },
    });
    setBusy(false);
    if (error) toast.error(error.message); else toast.success("Invites queued");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {session.title}
            <Badge variant="outline">{session.provider}</Badge>
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <JoinButton session={session} />
            <Button size="sm" variant="outline" onClick={() => downloadIcs(session)}>
              <CalIcon className="h-4 w-4" /> Download .ics
            </Button>
            <Button size="sm" variant="outline" onClick={sendInvites} disabled={busy || attendees.length === 0}>
              <Mail className="h-4 w-4" /> Send invites
            </Button>
            <span className="ml-auto text-xs text-muted-foreground">
              {new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }).format(new Date(session.starts_at))} EAT · {session.duration_minutes}m
            </span>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-sm font-semibold">Attendees ({attendees.length}{session.seat_limit ? ` / ${session.seat_limit}` : ""})</h4>
            </div>
            <div className="rounded-lg border divide-y">
              {attendees.length === 0 && <div className="p-3 text-sm text-muted-foreground">No attendees yet.</div>}
              {attendees.map((a) => (
                <div key={a.id} className="flex items-center gap-3 p-2.5">
                  <span className="flex-1 text-sm">{a.profile?.full_name ?? a.user_id.slice(0, 8)}</span>
                  <Badge variant="outline" className="text-[10px]">{a.source}</Badge>
                  {ended ? (
                    <div className="flex gap-1">
                      <Button size="sm" variant={a.attended === true ? "default" : "outline"} onClick={() => setAttendance(a.id, true)}>Present</Button>
                      <Button size="sm" variant={a.attended === false ? "destructive" : "outline"} onClick={() => setAttendance(a.id, false)}>Absent</Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => remove(a.id)}>Remove</Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {!ended && (
            <>
              <div>
                <h4 className="mb-2 text-sm font-semibold">Add cohort</h4>
                <div className="flex flex-wrap gap-2">
                  {cohorts.map((c) => (
                    <Button key={c.id} size="sm" variant="outline" onClick={() => addCohort(c.id)}>+ {c.name}</Button>
                  ))}
                  {cohorts.length === 0 && <span className="text-xs text-muted-foreground">No cohorts.</span>}
                </div>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-semibold">Add trainee</h4>
                <Input placeholder="Search by name..." value={search} onChange={(e) => setSearch(e.target.value)} />
                <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border divide-y">
                  {filtered.map((t) => (
                    <button key={t.user_id} onClick={() => addTrainee(t.user_id)} className="flex w-full items-center justify-between p-2 text-left text-sm hover:bg-muted">
                      <span>{t.full_name ?? t.user_id.slice(0, 8)}</span>
                      <span className="text-xs text-muted-foreground">+ Add</span>
                    </button>
                  ))}
                  {filtered.length === 0 && <div className="p-2 text-xs text-muted-foreground">No matches.</div>}
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
