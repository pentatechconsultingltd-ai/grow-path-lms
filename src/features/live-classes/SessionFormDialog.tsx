import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { LiveSession, LiveProvider, LiveSessionRecurrence } from "./types";

interface Props {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  tenantId: string;
  session?: LiveSession | null;
  onSaved: () => void;
}

const WEEKDAYS = [
  { v: 1, l: "M" }, { v: 2, l: "T" }, { v: 3, l: "W" },
  { v: 4, l: "T" }, { v: 5, l: "F" }, { v: 6, l: "S" }, { v: 0, l: "S" },
];

// Convert a Date to "YYYY-MM-DDTHH:mm" in Africa/Nairobi for input value
function toEatLocal(d: Date): { date: string; time: string } {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

// Build an ISO UTC string from EAT date+time (EAT is UTC+3, no DST)
function fromEatLocal(date: string, time: string): string {
  // Construct as "YYYY-MM-DDTHH:mm:00+03:00" then toISOString
  const iso = `${date}T${time}:00+03:00`;
  return new Date(iso).toISOString();
}

export function SessionFormDialog({ open, onOpenChange, tenantId, session, onSaved }: Props) {
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState<string>("none");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState(60);
  const [seatLimit, setSeatLimit] = useState<string>("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [provider, setProvider] = useState<LiveProvider>("zoom");
  const [recKind, setRecKind] = useState<LiveSessionRecurrence["kind"]>("none");
  const [recDays, setRecDays] = useState<number[]>([]);
  const [recOccurrences, setRecOccurrences] = useState<number>(4);
  const [recUntil, setRecUntil] = useState<string>("");
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    supabase.from("courses").select("id,title").eq("tenant_id", tenantId).limit(200)
      .then(({ data }) => setCourses(data ?? []));

    if (session) {
      const { date: d, time: t } = toEatLocal(new Date(session.starts_at));
      setTitle(session.title);
      setCourseId(session.course_id ?? "none");
      setDate(d); setTime(t);
      setDuration(session.duration_minutes);
      setSeatLimit(session.seat_limit ? String(session.seat_limit) : "");
      setMeetingUrl(session.meeting_url);
      setProvider(session.provider);
      const r = session.recurrence ?? { kind: "none" };
      setRecKind(r.kind); setRecDays(r.days ?? []);
      setRecOccurrences(r.occurrences ?? 4); setRecUntil(r.until ?? "");
    } else {
      const now = new Date(Date.now() + 60 * 60_000);
      const { date: d, time: t } = toEatLocal(now);
      setTitle(""); setCourseId("none"); setDate(d); setTime(t);
      setDuration(60); setSeatLimit(""); setMeetingUrl(""); setProvider("zoom");
      setRecKind("none"); setRecDays([]); setRecOccurrences(4); setRecUntil("");
    }
  }, [open, session, tenantId]);

  const toggleDay = (d: number) =>
    setRecDays((cur) => cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort());

  const submit = async () => {
    if (!title.trim() || !date || !time || !meetingUrl.trim()) {
      toast.error("Title, date, time and meeting link are required");
      return;
    }
    setBusy(true);
    try {
      const recurrence: LiveSessionRecurrence =
        recKind === "weekly" ? { kind: "weekly", days: recDays, until: recUntil || undefined }
        : recKind === "count" ? { kind: "count", occurrences: recOccurrences }
        : { kind: "none" };

      const payload = {
        tenant_id: tenantId,
        course_id: courseId === "none" ? null : courseId,
        title: title.trim(),
        starts_at: fromEatLocal(date, time),
        duration_minutes: duration,
        seat_limit: seatLimit ? Number(seatLimit) : null,
        meeting_url: meetingUrl.trim(),
        provider,
        recurrence: recurrence as any,
      };
      if (session) {
        const { error } = await supabase.from("live_sessions").update(payload).eq("id", session.id);
        if (error) throw error;
        toast.success("Session updated");
      } else {
        const { error } = await supabase.from("live_sessions").insert(payload);
        if (error) throw error;
        toast.success("Session created");
      }
      onSaved();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message ?? "Failed to save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{session ? "Edit session" : "Create live session"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Title *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Q3 Compliance Training" />
          </div>
          <div>
            <Label>Course (optional)</Label>
            <Select value={courseId} onValueChange={setCourseId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {courses.map((c) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Date (EAT)</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <Label>Start time (EAT)</Label>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Duration (minutes)</Label>
              <Input type="number" min={5} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
            </div>
            <div>
              <Label>Seat limit (optional)</Label>
              <Input type="number" min={1} value={seatLimit} onChange={(e) => setSeatLimit(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Label>Meeting link (Zoom or Meet)</Label>
              <Input value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} placeholder="https://zoom.us/j/..." />
            </div>
            <div>
              <Label>Provider</Label>
              <Select value={provider} onValueChange={(v) => setProvider(v as LiveProvider)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="zoom">Zoom</SelectItem>
                  <SelectItem value="meet">Google Meet</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2 rounded-lg border p-3">
            <Label>Repeat</Label>
            <Select value={recKind} onValueChange={(v) => setRecKind(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Does not repeat</SelectItem>
                <SelectItem value="weekly">Weekly on selected days</SelectItem>
                <SelectItem value="count">Fixed number of occurrences</SelectItem>
              </SelectContent>
            </Select>
            {recKind === "weekly" && (
              <div className="space-y-2">
                <div className="flex gap-1">
                  {WEEKDAYS.map((d) => (
                    <button key={d.v} type="button" onClick={() => toggleDay(d.v)}
                      className={`h-8 w-8 rounded-md border text-xs ${recDays.includes(d.v) ? "bg-primary text-primary-foreground" : "bg-background"}`}>
                      {d.l}
                    </button>
                  ))}
                </div>
                <div>
                  <Label>End date (optional)</Label>
                  <Input type="date" value={recUntil} onChange={(e) => setRecUntil(e.target.value)} />
                </div>
              </div>
            )}
            {recKind === "count" && (
              <div>
                <Label>Number of occurrences</Label>
                <Input type="number" min={2} max={52} value={recOccurrences} onChange={(e) => setRecOccurrences(Number(e.target.value))} />
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{session ? "Save changes" : "Create session"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
