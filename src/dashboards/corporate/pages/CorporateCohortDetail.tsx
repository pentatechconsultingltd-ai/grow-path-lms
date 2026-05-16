import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Archive, FileDown, AlertTriangle, Calendar } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { useCorporate as useTenant } from "../context";
import { toast } from "@/hooks/use-toast";
import { toTitleCase } from "@/lib/titleCase";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface Member { user_id: string; added_at: string; full_name: string | null; }
interface CohortCourse { course_id: string; title: string; is_mandatory: boolean; deadline: string | null; }

const CorporateCohortDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { tenant } = useTenant();
  const [cohort, setCohort] = useState<any>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [courses, setCourses] = useState<CohortCourse[]>([]);
  const [doneSet, setDoneSet] = useState<Set<string>>(new Set());
  const [completedAt, setCompletedAt] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!id || !tenant) return;
    setLoading(true);
    const { data: c } = await supabase.from("cohorts").select("*").eq("id", id).eq("tenant_id", tenant.id).maybeSingle();
    if (!c) { setLoading(false); return; }

    const [{ data: m }, { data: cc }] = await Promise.all([
      supabase.from("cohort_members").select("user_id, added_at").eq("cohort_id", id),
      supabase.from("cohort_courses").select("course_id, is_mandatory, deadline").eq("cohort_id", id),
    ]);
    const userIds = (m ?? []).map((x: any) => x.user_id);
    const courseIds = (cc ?? []).map((x: any) => x.course_id);

    const [{ data: profs }, { data: crs }, { data: enrolls }] = await Promise.all([
      userIds.length ? supabase.from("profiles").select("user_id, full_name").in("user_id", userIds) : Promise.resolve({ data: [] as any[] }),
      courseIds.length ? supabase.from("courses").select("id, title").in("id", courseIds) : Promise.resolve({ data: [] as any[] }),
      userIds.length && courseIds.length
        ? supabase.from("enrollments").select("user_id, course_id, completed_at").in("user_id", userIds).in("course_id", courseIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const pmap = new Map((profs ?? []).map((p: any) => [p.user_id, p.full_name]));
    const cmap = new Map((crs ?? []).map((cr: any) => [cr.id, cr.title]));
    const dSet = new Set<string>();
    const dAt = new Map<string, string>();
    (enrolls ?? []).forEach((e: any) => {
      if (e.completed_at) {
        dSet.add(`${e.user_id}|${e.course_id}`);
        dAt.set(`${e.user_id}|${e.course_id}`, e.completed_at);
      }
    });

    setCohort(c);
    setMembers((m ?? []).map((x: any) => ({ ...x, full_name: pmap.get(x.user_id) ?? null })));
    setCourses((cc ?? []).map((x: any) => ({ ...x, title: cmap.get(x.course_id) ?? "Course" })));
    setDoneSet(dSet);
    setCompletedAt(dAt);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id, tenant?.id]);

  const archive = async () => {
    if (!cohort) return;
    const today = new Date().toISOString().slice(0, 10);
    if (cohort.end_date > today) {
      toast({ title: "Cannot archive", description: "Cohort end date hasn't passed yet.", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("cohorts").update({ archived_at: new Date().toISOString() }).eq("id", cohort.id);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Cohort archived" });
    load();
  };

  const memberCompletion = (uid: string) => {
    if (courses.length === 0) return 0;
    const done = courses.filter((c) => doneSet.has(`${uid}|${c.course_id}`)).length;
    return Math.round((done / courses.length) * 100);
  };

  const cellState = (uid: string, c: CohortCourse): { label: string; tone: "done" | "late" | "due" | "open" } => {
    const completedDate = completedAt.get(`${uid}|${c.course_id}`);
    if (completedDate) {
      if (c.deadline && completedDate.slice(0, 10) > c.deadline) return { label: "Late", tone: "late" };
      return { label: "Done", tone: "done" };
    }
    if (c.deadline) {
      const today = new Date().toISOString().slice(0, 10);
      if (c.deadline < today) return { label: "Overdue", tone: "late" };
      return { label: `Due ${c.deadline}`, tone: "due" };
    }
    return { label: "—", tone: "open" };
  };

  const downloadReport = () => {
    if (!cohort) return;
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16);
    doc.text(`${tenant?.name ?? ""} — Cohort Report`, 14, 16);
    doc.setFontSize(11);
    doc.text(`Cohort: ${cohort.name}`, 14, 24);
    doc.text(`Department: ${cohort.department ?? "—"}`, 14, 30);
    doc.text(`Dates: ${cohort.start_date} → ${cohort.end_date}`, 14, 36);
    doc.text(`Trainees: ${members.length}/${cohort.seat_limit}    Generated: ${new Date().toLocaleString()}`, 14, 42);

    const headers = ["Trainee", ...courses.map((c) => c.title), "Completion %"];
    const rows = members.map((m) => [
      m.full_name || "Unnamed",
      ...courses.map((c) => cellState(m.user_id, c).label),
      `${memberCompletion(m.user_id)}%`,
    ]);

    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 50,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [229, 57, 53] },
    });

    doc.save(`${cohort.name.replace(/\s+/g, "-")}-report.pdf`);
  };

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-40 w-full" /></div>;
  if (!cohort) return <div className="text-sm text-muted-foreground">Cohort not found.</div>;

  const today = new Date().toISOString().slice(0, 10);
  const upcomingDeadlines = courses
    .filter((c) => c.is_mandatory && c.deadline && c.deadline >= today)
    .sort((a, b) => (a.deadline! < b.deadline! ? -1 : 1));

  return (
    <div className="space-y-6">
      <Link to="/corporate/cohorts" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> Back to cohorts
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{toTitleCase(cohort.name)}</h1>
          <p className="text-sm text-muted-foreground">
            {cohort.department && <>{toTitleCase(cohort.department)} · </>}
            {cohort.start_date} → {cohort.end_date} · seats {members.length}/{cohort.seat_limit}
            {cohort.archived_at && <Badge variant="outline" className="ml-2">Archived</Badge>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={downloadReport} disabled={members.length === 0 || courses.length === 0}>
            <FileDown className="mr-2 h-4 w-4" /> Generate report
          </Button>
          {!cohort.archived_at && cohort.end_date < today && (
            <Button variant="outline" onClick={archive}><Archive className="mr-2 h-4 w-4" /> Archive</Button>
          )}
        </div>
      </div>

      {upcomingDeadlines.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="h-4 w-4 text-amber-600" /> Mandatory deadlines</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm">
              {upcomingDeadlines.map((d) => (
                <li key={d.course_id} className="flex items-center gap-2">
                  <Calendar className="h-3 w-3 text-muted-foreground" />
                  <span className="font-medium">{d.title}</span> due <span className="font-medium">{d.deadline}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Trainee progress ({members.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No trainees yet. Invite from the Trainees tab.</p>
          ) : courses.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No courses assigned to this cohort yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[180px]">Trainee</TableHead>
                    {courses.map((c) => (
                      <TableHead key={c.course_id} className="min-w-[120px]">
                        <div className="flex flex-col">
                          <span>{c.title}</span>
                          {c.is_mandatory && <span className="text-[10px] font-normal uppercase text-amber-600">Mandatory</span>}
                          {c.deadline && <span className="text-[10px] font-normal text-muted-foreground">due {c.deadline}</span>}
                        </div>
                      </TableHead>
                    ))}
                    <TableHead className="min-w-[140px]">Overall</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((m) => {
                    const pct = memberCompletion(m.user_id);
                    return (
                      <TableRow key={m.user_id}>
                        <TableCell className="font-medium">{m.full_name || <span className="text-muted-foreground">Unnamed</span>}</TableCell>
                        {courses.map((c) => {
                          const s = cellState(m.user_id, c);
                          const cls = s.tone === "done" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : s.tone === "late" ? "bg-destructive/10 text-destructive"
                            : s.tone === "due" ? "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                            : "text-muted-foreground";
                          return (
                            <TableCell key={c.course_id}>
                              <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${cls}`}>{s.label}</span>
                            </TableCell>
                          );
                        })}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={pct} className="h-2 w-20" />
                            <span className="text-xs tabular-nums text-muted-foreground">{pct}%</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Assigned courses ({courses.length})</CardTitle></CardHeader>
        <CardContent>
          {courses.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No courses assigned.</p>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Course</TableHead><TableHead>Mandatory</TableHead><TableHead>Deadline</TableHead></TableRow></TableHeader>
              <TableBody>
                {courses.map((c) => (
                  <TableRow key={c.course_id}>
                    <TableCell>{c.title}</TableCell>
                    <TableCell>{c.is_mandatory ? <Badge>Yes</Badge> : <span className="text-muted-foreground">No</span>}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{c.deadline || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CorporateCohortDetail;
