import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { BookOpen, Plus, Users, Shield, Clock, ChevronLeft, ChevronRight } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { useCorporate as useTenant } from "../context";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { stripHtml } from "@/lib/html";

const PAGE_SIZE = 12;

interface Course {
  id: string; title: string; category: string; level: string;
  description: string | null; thumbnail_url: string | null;
  status: string; tenant_id: string | null; created_at: string;
}
interface Cohort { id: string; name: string; }

const CorporateCourses = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const [tab, setTab] = useState<"platform" | "ours">("platform");
  const [platform, setPlatform] = useState<Course[]>([]);
  const [ours, setOurs] = useState<Course[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [assignments, setAssignments] = useState<Map<string, Set<string>>>(new Map()); // courseId -> cohortIds
  const [completionByCourse, setCompletionByCourse] = useState<Map<string, number>>(new Map());
  const [mandatoryCourses, setMandatoryCourses] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [platformPage, setPlatformPage] = useState(1);
  const [oursPage, setOursPage] = useState(1);

  // Create-course sheet
  const [createOpen, setCreateOpen] = useState(false);
  const [cTitle, setCTitle] = useState("");
  const [cCategory, setCCategory] = useState("Compliance");
  const [cLevel, setCLevel] = useState("Beginner");
  const [cDesc, setCDesc] = useState("");
  const [cThumb, setCThumb] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!tenant) return;
    setLoading(true);
    const [{ data: platformCourses }, { data: tenantCourses }, { data: cohortRows }] = await Promise.all([
      supabase.from("courses").select("id, title, category, level, description, thumbnail_url, status, tenant_id, created_at, instructor_id").is("tenant_id", null).eq("is_published", true).order("created_at", { ascending: false }),
      supabase.from("courses").select("id, title, category, level, description, thumbnail_url, status, tenant_id, created_at").eq("tenant_id", tenant.id).order("created_at", { ascending: false }),
      supabase.from("cohorts").select("id, name").eq("tenant_id", tenant.id).is("archived_at", null),
    ]);

    setPlatform((platformCourses ?? []) as Course[]);
    setOurs((tenantCourses ?? []) as Course[]);
    setCohorts((cohortRows ?? []) as Cohort[]);

    // Existing assignments + mandatory + completion
    const cohortIds = (cohortRows ?? []).map((c: any) => c.id);
    if (cohortIds.length) {
      const { data: cc } = await supabase.from("cohort_courses")
        .select("course_id, cohort_id, is_mandatory").in("cohort_id", cohortIds);
      const map = new Map<string, Set<string>>();
      const mand = new Set<string>();
      (cc ?? []).forEach((row: any) => {
        const set = map.get(row.course_id) ?? new Set<string>();
        set.add(row.cohort_id);
        map.set(row.course_id, set);
        if (row.is_mandatory) mand.add(row.course_id);
      });
      setAssignments(map);
      setMandatoryCourses(mand);

      // Completion rate per tenant course
      const ourIds = (tenantCourses ?? []).map((c: any) => c.id);
      if (ourIds.length) {
        const [{ data: enrs }] = await Promise.all([
          supabase.from("enrollments").select("course_id, completed_at").in("course_id", ourIds),
        ]);
        const totals = new Map<string, { t: number; c: number }>();
        (enrs ?? []).forEach((e: any) => {
          const cur = totals.get(e.course_id) ?? { t: 0, c: 0 };
          cur.t++;
          if (e.completed_at) cur.c++;
          totals.set(e.course_id, cur);
        });
        const cmap = new Map<string, number>();
        totals.forEach((v, k) => cmap.set(k, v.t > 0 ? Math.round((v.c / v.t) * 100) : 0));
        setCompletionByCourse(cmap);
      }
    }
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [tenant?.id]);

  const toggleAssign = async (courseId: string, cohortId: string, on: boolean) => {
    const cur = new Map(assignments);
    const set = new Set(cur.get(courseId) ?? []);
    if (on) {
      set.add(cohortId);
      const { error } = await supabase.from("cohort_courses").insert({ course_id: courseId, cohort_id: cohortId, is_mandatory: false });
      if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    } else {
      set.delete(cohortId);
      const { error } = await supabase.from("cohort_courses").delete().eq("course_id", courseId).eq("cohort_id", cohortId);
      if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    }
    cur.set(courseId, set);
    setAssignments(cur);
    toast({ title: on ? "Assigned to cohort" : "Removed from cohort" });
  };

  const createCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || !user || !cTitle.trim()) return;
    setSaving(true);

    let thumbUrl: string | null = null;
    if (cThumb) {
      const path = `${tenant.id}/course-thumbnails/${Date.now()}-${cThumb.name}`;
      const { error: upErr } = await supabase.storage.from("tenant-assets").upload(path, cThumb);
      if (!upErr) {
        const { data: signed } = await supabase.storage.from("tenant-assets").createSignedUrl(path, 60 * 60 * 24 * 365);
        thumbUrl = signed?.signedUrl ?? null;
      }
    }

    const { error } = await supabase.from("courses").insert({
      title: cTitle, category: cCategory, level: cLevel, description: cDesc || null,
      thumbnail_url: thumbUrl, tenant_id: tenant.id, instructor_id: user.id, created_by: user.id,
      status: "draft", is_published: false, price: 0,
    });
    setSaving(false);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Course created", description: "Build curriculum next." });
    setCreateOpen(false);
    setCTitle(""); setCDesc(""); setCThumb(null);
    load();
  };

  const renderPlatformCard = (c: Course) => {
    const assigned = assignments.get(c.id) ?? new Set();
    return (
      <Card key={c.id} className="overflow-hidden">
        {c.thumbnail_url && <div className="aspect-video bg-muted" style={{ backgroundImage: `url(${c.thumbnail_url})`, backgroundSize: "cover", backgroundPosition: "center" }} />}
        <CardContent className="space-y-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-medium leading-tight">{c.title}</h3>
            <Badge variant="outline" className="shrink-0">{c.category}</Badge>
          </div>
          <p className="line-clamp-2 text-xs text-muted-foreground">{stripHtml(c.description) || "No description"}</p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" /> {c.level}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant={assigned.size ? "secondary" : "default"} size="sm" className="w-full">
                {assigned.size ? `Assigned to ${assigned.size} cohort${assigned.size > 1 ? "s" : ""}` : "Assign to cohort"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end">
              <DropdownMenuLabel>Assign to cohorts</DropdownMenuLabel>
              {cohorts.length === 0 ? (
                <div className="px-2 py-3 text-xs text-muted-foreground">Create a cohort first.</div>
              ) : cohorts.map((co) => (
                <DropdownMenuCheckboxItem
                  key={co.id}
                  checked={assigned.has(co.id)}
                  onCheckedChange={(v) => toggleAssign(c.id, co.id, !!v)}
                  onSelect={(e) => e.preventDefault()}
                >
                  {co.name}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </CardContent>
      </Card>
    );
  };

  const renderOurCard = (c: Course) => {
    const assigned = assignments.get(c.id) ?? new Set();
    const completion = completionByCourse.get(c.id) ?? 0;
    const isMandatory = mandatoryCourses.has(c.id);
    return (
      <Card key={c.id} className="overflow-hidden">
        {c.thumbnail_url
          ? <div className="aspect-video bg-muted" style={{ backgroundImage: `url(${c.thumbnail_url})`, backgroundSize: "cover", backgroundPosition: "center" }} />
          : <div className="flex aspect-video items-center justify-center bg-primary/10"><BookOpen className="h-10 w-10 text-muted-foreground" /></div>}
        <CardContent className="space-y-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <Link to={`/instructor/courses/${c.id}/curriculum`} className="font-medium leading-tight text-foreground hover:underline">{c.title}</Link>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Badge variant={c.status === "published" ? "default" : "outline"}>{c.status}</Badge>
              {isMandatory && <Badge variant="destructive" className="gap-1"><Shield className="h-3 w-3" /> Mandatory</Badge>}
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {assigned.size} cohort{assigned.size === 1 ? "" : "s"}</span>
            <span>{completion}% completion</span>
          </div>
          <Button asChild variant="outline" size="sm" className="w-full">
            <Link to={`/instructor/courses/${c.id}/curriculum`}>Open builder</Link>
          </Button>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Courses</h1>
          <p className="text-sm text-muted-foreground">Catalog content and your tenant's private courses.</p>
        </div>
        {tab === "ours" && (
          <Sheet open={createOpen} onOpenChange={setCreateOpen}>
            <SheetTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Create course</Button></SheetTrigger>
            <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
              <SheetHeader><SheetTitle>New tenant course</SheetTitle></SheetHeader>
              <form onSubmit={createCourse} className="mt-6 space-y-4">
                <div><Label>Title *</Label><Input value={cTitle} onChange={(e) => setCTitle(e.target.value)} required maxLength={140} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Category</Label><Input value={cCategory} onChange={(e) => setCCategory(e.target.value)} /></div>
                  <div><Label>Level</Label><Input value={cLevel} onChange={(e) => setCLevel(e.target.value)} /></div>
                </div>
                <div><Label>Description</Label><Textarea rows={4} value={cDesc} onChange={(e) => setCDesc(e.target.value)} maxLength={1000} /></div>
                <div>
                  <Label>Thumbnail (uploaded to your tenant-private bucket)</Label>
                  <Input type="file" accept="image/*" onChange={(e) => setCThumb(e.target.files?.[0] ?? null)} />
                </div>
                <Button type="submit" disabled={saving} className="w-full">{saving ? "Creating…" : "Create course"}</Button>
                <p className="text-xs text-muted-foreground">After creation, open the builder to add modules, lessons, videos, and quizzes.</p>
              </form>
            </SheetContent>
          </Sheet>
        )}
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList>
          <TabsTrigger value="platform">Platform courses ({platform.length})</TabsTrigger>
          <TabsTrigger value="ours">Our courses ({ours.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="platform" className="mt-4">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1,2,3].map((i) => <Skeleton key={i} className="h-72 w-full" />)}
            </div>
          ) : platform.length === 0 ? (
            <div className="rounded-lg border bg-muted/20 py-12 text-center">
              <BookOpen className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
              <p className="font-medium">No platform courses available on your plan</p>
              <p className="text-sm text-muted-foreground">Contact your account manager to add catalog content.</p>
            </div>
          ) : (
            <PaginatedGrid items={platform} page={platformPage} setPage={setPlatformPage} render={renderPlatformCard} />
          )}
        </TabsContent>

        <TabsContent value="ours" className="mt-4">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1,2,3].map((i) => <Skeleton key={i} className="h-72 w-full" />)}
            </div>
          ) : ours.length === 0 ? (
            <div className="rounded-lg border bg-muted/20 py-12 text-center">
              <BookOpen className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
              <p className="font-medium">No tenant courses yet</p>
              <p className="mb-4 text-sm text-muted-foreground">Create private courses only your trainees can see.</p>
              <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 h-4 w-4" /> Create course</Button>
            </div>
          ) : (
            <PaginatedGrid items={ours} page={oursPage} setPage={setOursPage} render={renderOurCard} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

const PaginatedGrid = ({
  items,
  page,
  setPage,
  render,
}: {
  items: Course[];
  page: number;
  setPage: (n: number) => void;
  render: (c: Course) => JSX.Element;
}) => {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, total);
  const slice = items.slice(start, end);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{slice.map(render)}</div>
      <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
        <span>Showing {start + 1}–{end} of {total} courses</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>
          <span>Page {safePage} of {totalPages}</span>
          <Button variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CorporateCourses;
