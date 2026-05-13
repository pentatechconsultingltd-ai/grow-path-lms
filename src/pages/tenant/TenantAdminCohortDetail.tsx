import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Archive } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/contexts/TenantContext";
import { toast } from "@/hooks/use-toast";

const TenantAdminCohortDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { tenant } = useTenant();
  const [cohort, setCohort] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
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
    const [{ data: profs }, { data: crs }] = await Promise.all([
      userIds.length ? supabase.from("profiles").select("user_id, full_name").in("user_id", userIds) : Promise.resolve({ data: [] as any[] }),
      courseIds.length ? supabase.from("courses").select("id, title").in("id", courseIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    const pmap = new Map((profs ?? []).map((p: any) => [p.user_id, p.full_name]));
    const cmap = new Map((crs ?? []).map((cr: any) => [cr.id, cr.title]));
    setCohort(c);
    setMembers((m ?? []).map((x: any) => ({ ...x, full_name: pmap.get(x.user_id) ?? null })));
    setCourses((cc ?? []).map((x: any) => ({ ...x, title: cmap.get(x.course_id) ?? "Unknown" })));
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id, tenant?.id]);

  const archive = async () => {
    if (!cohort) return;
    const { error } = await supabase.from("cohorts").update({ archived_at: new Date().toISOString() }).eq("id", cohort.id);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Cohort archived" });
    load();
  };

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-40 w-full" /></div>;
  if (!cohort) return <div className="text-sm text-muted-foreground">Cohort not found.</div>;

  return (
    <div className="space-y-6">
      <Link to="/tenant/cohorts" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> Back to cohorts
      </Link>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{cohort.name}</h1>
          <p className="text-sm text-muted-foreground">
            {cohort.department && <>{cohort.department} · </>}
            {cohort.start_date} → {cohort.end_date} · seats {members.length}/{cohort.seat_limit}
            {cohort.archived_at && <Badge variant="outline" className="ml-2">Archived</Badge>}
          </p>
        </div>
        {!cohort.archived_at && (
          <Button variant="outline" onClick={archive}><Archive className="mr-2 h-4 w-4" /> Archive</Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Trainees ({members.length})</CardTitle></CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No trainees yet. Invite from the Trainees tab.</p>
            ) : (
              <Table>
                <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Joined</TableHead></TableRow></TableHeader>
                <TableBody>
                  {members.map((m) => (
                    <TableRow key={m.user_id}>
                      <TableCell>{m.full_name || <span className="text-muted-foreground">Unnamed</span>}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{new Date(m.added_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
    </div>
  );
};

export default TenantAdminCohortDetail;
