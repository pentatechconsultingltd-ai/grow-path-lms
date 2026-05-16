import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2 } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  tenantId: string;
  traineeId: string | null;
  traineeName?: string;
}

export const TraineeProfileDrawer = ({ open, onOpenChange, tenantId, traineeId, traineeName }: Props) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [mentors, setMentors] = useState<{ user_id: string; name: string }[]>([]);
  const [assignedMentor, setAssignedMentor] = useState<string>("");
  const [notes, setNotes] = useState<any[]>([]);
  const [newNote, setNewNote] = useState("");

  useEffect(() => {
    if (!open || !traineeId) return;
    (async () => {
      setLoading(true);
      const [{ data: profile }, { data: members }, { data: certs }, { data: mentorRows }, { data: mentorAssign }, { data: noteRows }] = await Promise.all([
        supabase.from("profiles").select("full_name, last_active_at").eq("user_id", traineeId).maybeSingle(),
        supabase.from("cohort_members").select("cohort_id, added_at, cohorts(name)").eq("user_id", traineeId),
        supabase.from("certificates").select("course_id, issued_at, courses(title)" as any).eq("user_id", traineeId),
        supabase.from("user_roles").select("user_id, profiles(full_name)" as any).eq("tenant_id", tenantId).eq("role", "instructor"),
        supabase.from("trainee_mentors").select("mentor_user_id").eq("tenant_id", tenantId).eq("trainee_user_id", traineeId).maybeSingle(),
        supabase.from("trainee_notes").select("id, body, created_at").eq("tenant_id", tenantId).eq("trainee_user_id", traineeId).order("created_at", { ascending: false }),
      ]);

      const cohortIds = (members ?? []).map((m: any) => m.cohort_id);
      const { data: cc } = cohortIds.length
        ? await supabase.from("cohort_courses").select("course_id, courses(title)" as any).in("cohort_id", cohortIds)
        : { data: [] as any[] };
      const courseIds = Array.from(new Set((cc ?? []).map((c: any) => c.course_id)));
      const { data: ens } = courseIds.length
        ? await supabase.from("enrollments").select("course_id, completed_at").eq("user_id", traineeId).in("course_id", courseIds)
        : { data: [] as any[] };

      const completed = (ens ?? []).filter((e) => e.completed_at).length;
      const completion = courseIds.length ? Math.round((completed / courseIds.length) * 100) : 0;

      setData({
        profile, members: members ?? [], certs: certs ?? [], courses: cc ?? [],
        enrollments: ens ?? [], completion,
      });
      setMentors((mentorRows ?? []).map((m: any) => ({ user_id: m.user_id, name: m.profiles?.full_name ?? "Instructor" })));
      setAssignedMentor((mentorAssign as any)?.mentor_user_id ?? "");
      setNotes(noteRows ?? []);
      setLoading(false);
    })();
  }, [open, traineeId, tenantId]);

  const assignMentor = async (mentorId: string) => {
    if (!traineeId) return;
    const { error } = await supabase.from("trainee_mentors").upsert({
      tenant_id: tenantId, trainee_user_id: traineeId, mentor_user_id: mentorId,
    });
    if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
    else { setAssignedMentor(mentorId); toast({ title: "Mentor assigned" }); }
  };

  const addNote = async () => {
    if (!traineeId || !user || !newNote.trim()) return;
    const { data: ins, error } = await supabase.from("trainee_notes").insert({
      tenant_id: tenantId, trainee_user_id: traineeId, author_id: user.id, body: newNote.trim(),
    }).select().single();
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    setNotes([ins, ...notes]); setNewNote("");
  };

  const deleteNote = async (id: string) => {
    const { error } = await supabase.from("trainee_notes").delete().eq("id", id);
    if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
    else setNotes(notes.filter((n) => n.id !== id));
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader><SheetTitle>{traineeName ?? data?.profile?.full_name ?? "Trainee"}</SheetTitle></SheetHeader>
        {loading ? (
          <div className="space-y-3 mt-4">{[1,2,3,4].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        ) : (
          <div className="space-y-6 mt-4">
            <section>
              <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Overall completion</p>
              <Progress value={data.completion} className="h-2" />
              <p className="text-sm mt-1">{data.completion}% across {data.courses.length} assigned courses</p>
              <p className="text-xs text-muted-foreground mt-1">Last active: {data.profile?.last_active_at ? new Date(data.profile.last_active_at).toLocaleString() : "Never"}</p>
            </section>

            <section>
              <Label>Assigned mentor</Label>
              <Select value={assignedMentor} onValueChange={assignMentor}>
                <SelectTrigger><SelectValue placeholder="Pick a mentor" /></SelectTrigger>
                <SelectContent>
                  {mentors.length === 0 && <div className="px-2 py-1 text-xs text-muted-foreground">No instructors in tenant</div>}
                  {mentors.map((m) => <SelectItem key={m.user_id} value={m.user_id}>{m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </section>

            <section>
              <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Cohort history</p>
              {data.members.length === 0 ? <p className="text-sm text-muted-foreground">No cohorts yet.</p> : (
                <ul className="space-y-1">{data.members.map((m: any) => (
                  <li key={m.cohort_id} className="text-sm flex justify-between border-b py-1">
                    <span>{m.cohorts?.name}</span>
                    <span className="text-xs text-muted-foreground">{new Date(m.added_at).toLocaleDateString()}</span>
                  </li>
                ))}</ul>
              )}
            </section>

            <section>
              <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Certificates ({data.certs.length})</p>
              <div className="flex flex-wrap gap-1">
                {data.certs.length === 0 ? <p className="text-sm text-muted-foreground">None yet.</p> :
                  data.certs.map((c: any, i: number) => <Badge key={i} variant="secondary">{c.courses?.title ?? "Course"}</Badge>)}
              </div>
            </section>

            <section>
              <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Admin notes (private)</p>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Textarea rows={2} value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Add a private note..." />
                  <Button onClick={addNote} disabled={!newNote.trim()}>Add</Button>
                </div>
                {notes.map((n) => (
                  <div key={n.id} className="rounded border p-2 text-sm bg-muted/40 flex justify-between gap-2">
                    <div>
                      <p>{n.body}</p>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString()}</p>
                    </div>
                    <button onClick={() => deleteNote(n.id)} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};
