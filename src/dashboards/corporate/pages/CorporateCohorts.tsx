import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Plus, Users, Calendar, Search } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { useCorporate as useTenant } from "../context";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { toTitleCase } from "@/lib/titleCase";

interface Cohort {
  id: string; name: string; department: string | null;
  start_date: string; end_date: string; seat_limit: number;
  archived_at: string | null;
  member_count: number; course_count: number; completion: number;
}

interface CourseOption { id: string; title: string; }

const statusFor = (c: Cohort): { label: string; variant: "default" | "secondary" | "outline" } => {
  if (c.archived_at) return { label: "Archived", variant: "outline" };
  const today = new Date().toISOString().slice(0, 10);
  if (today < c.start_date) return { label: "Upcoming", variant: "secondary" };
  if (today > c.end_date) return { label: "Completed", variant: "outline" };
  return { label: "Active", variant: "default" };
};

const CorporateCohorts = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const [open, setOpen] = useState(false);
  const [courseOptions, setCourseOptions] = useState<CourseOption[]>([]);
  const [courseSearch, setCourseSearch] = useState("");

  // Form state
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [seats, setSeats] = useState(50);
  const [selectedCourses, setSelectedCourses] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!tenant) return;
    setLoading(true);
    const { data } = await supabase
      .from("cohorts")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("start_date", { ascending: false });
    const list = (data ?? []) as any[];

    if (list.length) {
      const ids = list.map((c) => c.id);
      const [{ data: members }, { data: cohortCourses }] = await Promise.all([
        supabase.from("cohort_members").select("cohort_id, user_id").in("cohort_id", ids),
        supabase.from("cohort_courses").select("cohort_id, course_id").in("cohort_id", ids),
      ]);

      const memByCohort = new Map<string, string[]>();
      (members ?? []).forEach((m: any) => memByCohort.set(m.cohort_id, [...(memByCohort.get(m.cohort_id) ?? []), m.user_id]));
      const ccByCohort = new Map<string, string[]>();
      (cohortCourses ?? []).forEach((cc: any) => ccByCohort.set(cc.cohort_id, [...(ccByCohort.get(cc.cohort_id) ?? []), cc.course_id]));

      // Per-cohort completion via single enrollments query
      const allUserIds = Array.from(new Set((members ?? []).map((m: any) => m.user_id)));
      const allCourseIds = Array.from(new Set((cohortCourses ?? []).map((cc: any) => cc.course_id)));
      let enrollDone: any[] = [];
      if (allUserIds.length && allCourseIds.length) {
        const { data: ed } = await supabase
          .from("enrollments")
          .select("user_id, course_id")
          .in("user_id", allUserIds).in("course_id", allCourseIds)
          .not("completed_at", "is", null);
        enrollDone = ed ?? [];
      }
      const doneSet = new Set(enrollDone.map((e: any) => `${e.user_id}|${e.course_id}`));

      list.forEach((c: any) => {
        const uIds = memByCohort.get(c.id) ?? [];
        const cIds = ccByCohort.get(c.id) ?? [];
        c.member_count = uIds.length;
        c.course_count = cIds.length;
        const expected = uIds.length * cIds.length;
        if (expected === 0) { c.completion = 0; return; }
        let done = 0;
        uIds.forEach((u: string) => cIds.forEach((cid: string) => { if (doneSet.has(`${u}|${cid}`)) done++; }));
        c.completion = Math.round((done / expected) * 100);
      });
    }
    setCohorts(list as Cohort[]);
    setLoading(false);
  };

  const loadCourseOptions = async () => {
    if (!tenant) return;
    // Tenant-owned + platform-published (tenant_id null)
    const { data } = await supabase
      .from("courses")
      .select("id, title, tenant_id, is_published, status")
      .or(`tenant_id.eq.${tenant.id},and(tenant_id.is.null,is_published.eq.true)`)
      .order("title");
    setCourseOptions((data ?? []).filter((c: any) => c.tenant_id === tenant.id || c.is_published).map((c: any) => ({ id: c.id, title: c.title })));
  };

  useEffect(() => { load(); loadCourseOptions(); /* eslint-disable-next-line */ }, [tenant?.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || !user) return;
    if (!name || !start || !end) { toast({ title: "Missing fields", variant: "destructive" }); return; }
    if (end < start) { toast({ title: "End date must be after start", variant: "destructive" }); return; }
    setSaving(true);
    const { data: created, error } = await supabase.from("cohorts").insert({
      tenant_id: tenant.id, name, department: department || null,
      start_date: start, end_date: end, seat_limit: seats, created_by: user.id,
    }).select("id").single();
    if (error || !created) { setSaving(false); toast({ title: "Failed", description: error?.message, variant: "destructive" }); return; }

    if (selectedCourses.size > 0) {
      const rows = Array.from(selectedCourses).map((cid) => ({ cohort_id: created.id, course_id: cid, is_mandatory: false }));
      await supabase.from("cohort_courses").insert(rows);
    }

    setSaving(false);
    toast({ title: "Cohort created" });
    setOpen(false);
    setName(""); setDepartment(""); setStart(""); setEnd(""); setSeats(50); setSelectedCourses(new Set());
    // Navigate via Link click effect — simpler: just reload + admin can click in
    window.location.href = `/corporate/cohorts/${created.id}`;
  };

  const visible = cohorts.filter((c) => showArchived ? !!c.archived_at : !c.archived_at);
  const filteredCourseOptions = courseOptions.filter((c) => c.title.toLowerCase().includes(courseSearch.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Cohorts</h1>
          <p className="text-sm text-muted-foreground">Named groups of trainees with shared courses and dates.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? "Show active" : "Show archived"}
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Create cohort</Button>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
              <SheetHeader><SheetTitle>New cohort</SheetTitle></SheetHeader>
              <form onSubmit={submit} className="mt-6 space-y-4">
                <div><Label>Name *</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div><Label>Department (optional)</Label><Input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="e.g. Customer Care" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Start date *</Label><Input type="date" value={start} onChange={(e) => setStart(e.target.value)} required /></div>
                  <div><Label>End date *</Label><Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} required /></div>
                </div>
                <div><Label>Seat limit</Label><Input type="number" min={1} value={seats} onChange={(e) => setSeats(Number(e.target.value))} /></div>

                <div>
                  <Label>Assign courses ({selectedCourses.size} selected)</Label>
                  <div className="relative mt-1">
                    <Search className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-8" placeholder="Search courses…" value={courseSearch} onChange={(e) => setCourseSearch(e.target.value)} />
                  </div>
                  <div className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-md border p-2">
                    {filteredCourseOptions.length === 0 ? (
                      <p className="py-3 text-center text-xs text-muted-foreground">No courses available.</p>
                    ) : filteredCourseOptions.map((c) => (
                      <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded p-1.5 text-sm hover:bg-muted">
                        <Checkbox
                          checked={selectedCourses.has(c.id)}
                          onCheckedChange={(v) => {
                            const next = new Set(selectedCourses);
                            if (v) next.add(c.id); else next.delete(c.id);
                            setSelectedCourses(next);
                          }}
                        />
                        <span className="truncate">{c.title}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <Button type="submit" disabled={saving} className="w-full">{saving ? "Creating…" : "Create cohort"}</Button>
              </form>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>{showArchived ? "Archived" : "Cohorts"} ({visible.length})</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">{[1,2,3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="mb-3 h-10 w-10 text-muted-foreground" />
              <p className="font-medium">{showArchived ? "No archived cohorts" : "No cohorts yet"}</p>
              {!showArchived && <>
                <p className="mb-4 text-sm text-muted-foreground">Create your first cohort to start onboarding trainees.</p>
                <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> Create cohort</Button>
              </>}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead><TableHead>Department</TableHead>
                    <TableHead>Start</TableHead><TableHead>End</TableHead>
                    <TableHead>Trainees</TableHead><TableHead>Courses</TableHead>
                    <TableHead className="min-w-[140px]">Completion</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((c) => {
                    const s = statusFor(c);
                    return (
                      <TableRow
                        key={c.id}
                        onClick={() => navigate(`/corporate/cohorts/${c.id}`)}
                        className="cursor-pointer hover:bg-muted/50"
                      >
                        <TableCell>
                          <Link
                            to={`/corporate/cohorts/${c.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-medium capitalize text-primary hover:underline"
                          >
                            {toTitleCase(c.name)}
                          </Link>
                        </TableCell>
                        <TableCell className="capitalize text-muted-foreground">{c.department ? toTitleCase(c.department) : "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          <div className="flex items-center gap-1"><Calendar className="h-3 w-3" />{c.start_date}</div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{c.end_date}</TableCell>
                        <TableCell>{c.member_count} / {c.seat_limit}</TableCell>
                        <TableCell>{c.course_count}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={c.completion} className="h-2 w-20" />
                            <span className="text-xs tabular-nums text-muted-foreground">{c.completion}%</span>
                          </div>
                        </TableCell>
                        <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CorporateCohorts;
