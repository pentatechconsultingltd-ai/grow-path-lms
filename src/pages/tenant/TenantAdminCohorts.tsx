import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Users, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/contexts/TenantContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

interface Cohort {
  id: string; name: string; department: string | null;
  start_date: string; end_date: string; seat_limit: number;
  archived_at: string | null;
  member_count?: number; course_count?: number;
}

const statusFor = (c: Cohort): { label: string; variant: "default" | "secondary" | "outline" } => {
  if (c.archived_at) return { label: "Archived", variant: "outline" };
  const today = new Date().toISOString().slice(0, 10);
  if (today < c.start_date) return { label: "Upcoming", variant: "secondary" };
  if (today > c.end_date) return { label: "Completed", variant: "outline" };
  return { label: "Active", variant: "default" };
};

const TenantAdminCohorts = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const [open, setOpen] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [seats, setSeats] = useState(50);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!tenant) return;
    setLoading(true);
    const { data } = await supabase
      .from("cohorts")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("start_date", { ascending: false });
    const list = (data ?? []) as Cohort[];
    if (list.length) {
      const ids = list.map((c) => c.id);
      const [{ data: members }, { data: courses }] = await Promise.all([
        supabase.from("cohort_members").select("cohort_id").in("cohort_id", ids),
        supabase.from("cohort_courses").select("cohort_id").in("cohort_id", ids),
      ]);
      const mc: Record<string, number> = {};
      const cc: Record<string, number> = {};
      (members ?? []).forEach((m: any) => { mc[m.cohort_id] = (mc[m.cohort_id] ?? 0) + 1; });
      (courses ?? []).forEach((c: any) => { cc[c.cohort_id] = (cc[c.cohort_id] ?? 0) + 1; });
      list.forEach((c) => { c.member_count = mc[c.id] ?? 0; c.course_count = cc[c.id] ?? 0; });
    }
    setCohorts(list);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [tenant?.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || !user) return;
    if (!name || !start || !end) { toast({ title: "Missing fields", variant: "destructive" }); return; }
    if (end < start) { toast({ title: "End date must be after start", variant: "destructive" }); return; }
    setSaving(true);
    const { error } = await supabase.from("cohorts").insert({
      tenant_id: tenant.id, name, department: department || null,
      start_date: start, end_date: end, seat_limit: seats, created_by: user.id,
    });
    setSaving(false);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Cohort created" });
    setOpen(false); setName(""); setDepartment(""); setStart(""); setEnd(""); setSeats(50);
    load();
  };

  const visible = cohorts.filter((c) => showArchived ? !!c.archived_at : !c.archived_at);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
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
                <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div><Label>Department (optional)</Label><Input value={department} onChange={(e) => setDepartment(e.target.value)} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Start date</Label><Input type="date" value={start} onChange={(e) => setStart(e.target.value)} required /></div>
                  <div><Label>End date</Label><Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} required /></div>
                </div>
                <div><Label>Seat limit</Label><Input type="number" min={1} value={seats} onChange={(e) => setSeats(Number(e.target.value))} /></div>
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
              <p className="font-medium">No cohorts yet</p>
              <p className="mb-4 text-sm text-muted-foreground">Create your first cohort to start onboarding trainees.</p>
              <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" /> Create cohort</Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead><TableHead>Department</TableHead>
                  <TableHead>Dates</TableHead><TableHead>Trainees</TableHead>
                  <TableHead>Courses</TableHead><TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((c) => {
                  const s = statusFor(c);
                  return (
                    <TableRow key={c.id} className="cursor-pointer">
                      <TableCell>
                        <Link to={`/tenant/cohorts/${c.id}`} className="font-medium text-primary hover:underline">{c.name}</Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{c.department || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        <div className="flex items-center gap-1"><Calendar className="h-3 w-3" />{c.start_date} → {c.end_date}</div>
                      </TableCell>
                      <TableCell>{c.member_count ?? 0} / {c.seat_limit}</TableCell>
                      <TableCell>{c.course_count ?? 0}</TableCell>
                      <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TenantAdminCohorts;
