import { useEffect, useMemo, useState } from "react";
import { PendingInvitationsEnhanced } from "@/features/trainees/PendingInvitationsEnhanced";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Mail, Link2, Upload, Copy, Search, MoreVertical, Eye, ArrowRightLeft, Ban, Trash2 } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { useInstitution as useTenant } from "../context";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

type StatusFilter = "all" | "active" | "invited" | "suspended";
type RangeFilter = "all" | "lt30" | "30_70" | "gt70";

interface Trainee {
  user_id: string;
  full_name: string | null;
  email: string | null;
  cohorts: { id: string; name: string }[];
  completion: number;
  last_login: string | null;
  is_suspended: boolean;
}
interface Cohort { id: string; name: string; seat_limit: number; }
interface Invitation { id: string; email: string; status: string; created_at: string; cohort_id: string | null; }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const randomToken = (n = 24) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(n))).map((x) => chars[x % chars.length]).join("");
};

const InstitutionTrainees = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const [trainees, setTrainees] = useState<Trainee[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [rangeFilter, setRangeFilter] = useState<RangeFilter>("all");

  // Modals
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmails, setInviteEmails] = useState("");
  const [inviteCohort, setInviteCohort] = useState<string>("");

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkCohort, setLinkCohort] = useState<string>("");
  const [linkExpiry, setLinkExpiry] = useState("");
  const [linkMaxUses, setLinkMaxUses] = useState<string>("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);

  const [csvOpen, setCsvOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<{ email: string; full_name: string; valid: boolean; reason?: string }[]>([]);
  const [csvCohort, setCsvCohort] = useState<string>("");

  // Per-trainee actions
  const [progressTrainee, setProgressTrainee] = useState<Trainee | null>(null);
  const [progressData, setProgressData] = useState<any[]>([]);
  const [moveTarget, setMoveTarget] = useState<Trainee | null>(null);
  const [moveCohort, setMoveCohort] = useState<string>("");

  const load = async () => {
    if (!tenant) return;
    setLoading(true);
    const [{ data: roles }, { data: cohortRows }, { data: invs }] = await Promise.all([
      supabase.from("user_roles").select("user_id").eq("tenant_id", tenant.id).eq("role", "student"),
      supabase.from("cohorts").select("id, name, seat_limit").eq("tenant_id", tenant.id).is("archived_at", null),
      supabase.from("corporate_invitations").select("id, email, status, created_at, cohort_id").eq("tenant_id", tenant.id).order("created_at", { ascending: false }),
    ]);
    const userIds = (roles ?? []).map((r: any) => r.user_id);

    const [{ data: profs }, { data: members }, { data: cohortCourses }] = await Promise.all([
      userIds.length ? supabase.from("profiles").select("user_id, full_name, is_suspended").in("user_id", userIds) : Promise.resolve({ data: [] as any[] }),
      userIds.length ? supabase.from("cohort_members").select("user_id, cohort_id").in("user_id", userIds) : Promise.resolve({ data: [] as any[] }),
      cohortRows && cohortRows.length
        ? supabase.from("cohort_courses").select("cohort_id, course_id").in("cohort_id", cohortRows.map((c: any) => c.id))
        : Promise.resolve({ data: [] as any[] }),
    ]);

    // enrollments for completion
    let doneSet = new Set<string>();
    const allCourseIds = Array.from(new Set((cohortCourses ?? []).map((cc: any) => cc.course_id)));
    if (userIds.length && allCourseIds.length) {
      const { data: ed } = await supabase
        .from("enrollments")
        .select("user_id, course_id, last_accessed_at, completed_at")
        .in("user_id", userIds).in("course_id", allCourseIds);
      (ed ?? []).forEach((e: any) => {
        if (e.completed_at) doneSet.add(`${e.user_id}|${e.course_id}`);
      });
    }
    // last_login proxy = latest enrollment.last_accessed_at
    const { data: lastAccess } = userIds.length
      ? await supabase.from("enrollments").select("user_id, last_accessed_at").in("user_id", userIds).not("last_accessed_at", "is", null)
      : { data: [] as any[] };
    const lastMap = new Map<string, string>();
    (lastAccess ?? []).forEach((r: any) => {
      const cur = lastMap.get(r.user_id);
      if (!cur || r.last_accessed_at > cur) lastMap.set(r.user_id, r.last_accessed_at);
    });

    const cohortMap = new Map((cohortRows ?? []).map((c: any) => [c.id, c.name]));
    const ccMap = new Map<string, string[]>();
    (cohortCourses ?? []).forEach((cc: any) => ccMap.set(cc.cohort_id, [...(ccMap.get(cc.cohort_id) ?? []), cc.course_id]));

    const profMap = new Map((profs ?? []).map((p: any) => [p.user_id, p]));
    const memByUser = new Map<string, string[]>();
    (members ?? []).forEach((m: any) => memByUser.set(m.user_id, [...(memByUser.get(m.user_id) ?? []), m.cohort_id]));

    setTrainees(userIds.map((uid) => {
      const userCohorts = (memByUser.get(uid) ?? []).map((cid) => ({ id: cid, name: cohortMap.get(cid) ?? "" })).filter((c) => c.name);
      const courseIds = Array.from(new Set(userCohorts.flatMap((c) => ccMap.get(c.id) ?? [])));
      const completed = courseIds.filter((cid) => doneSet.has(`${uid}|${cid}`)).length;
      const completion = courseIds.length ? Math.round((completed / courseIds.length) * 100) : 0;
      const prof = profMap.get(uid);
      return {
        user_id: uid,
        full_name: prof?.full_name ?? null,
        email: null,
        cohorts: userCohorts,
        completion,
        last_login: lastMap.get(uid) ?? null,
        is_suspended: !!prof?.is_suspended,
      };
    }));
    setCohorts((cohortRows ?? []) as Cohort[]);
    setInvitations((invs ?? []) as Invitation[]);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [tenant?.id]);

  const filtered = useMemo(() => trainees.filter((t) => {
    if (search && !((t.full_name ?? "").toLowerCase().includes(search.toLowerCase()))) return false;
    if (cohortFilter !== "all" && !t.cohorts.some((c) => c.id === cohortFilter)) return false;
    if (statusFilter === "suspended" && !t.is_suspended) return false;
    if (statusFilter === "active" && t.is_suspended) return false;
    if (rangeFilter === "lt30" && t.completion >= 30) return false;
    if (rangeFilter === "30_70" && (t.completion < 30 || t.completion > 70)) return false;
    if (rangeFilter === "gt70" && t.completion <= 70) return false;
    return true;
  }), [trainees, search, cohortFilter, statusFilter, rangeFilter]);

  const sendInvitations = async () => {
    if (!tenant || !user) return;
    const raw = inviteEmails.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);
    const emails = Array.from(new Set(raw));
    const valid = emails.filter((e) => EMAIL_RE.test(e));
    const invalid = emails.filter((e) => !EMAIL_RE.test(e));
    if (invalid.length) toast({ title: `${invalid.length} invalid email${invalid.length > 1 ? "s" : ""} skipped`, description: invalid.slice(0, 3).join(", ") });
    if (!valid.length) { toast({ title: "No valid emails", variant: "destructive" }); return; }
    const rows = valid.map((email) => ({
      tenant_id: tenant.id, cohort_id: inviteCohort || null, email,
      token: randomToken(), invited_by: user.id, status: "pending",
    }));
    const { error } = await supabase.from("corporate_invitations").insert(rows);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: `Invited ${rows.length} trainees` });
    setInviteOpen(false); setInviteEmails(""); setInviteCohort("");
    load();
  };

  const generateLink = async () => {
    if (!tenant || !user || !linkCohort) { toast({ title: "Pick a cohort", variant: "destructive" }); return; }
    const cohort = cohorts.find((c) => c.id === linkCohort);
    if (!cohort) return;
    const token = randomToken(8);
    // Default expiry = cohort end date if available
    const { data: cohortFull } = await supabase.from("cohorts").select("end_date").eq("id", linkCohort).maybeSingle();
    const finalExpiry = linkExpiry
      ? new Date(linkExpiry).toISOString()
      : cohortFull?.end_date ? new Date(`${cohortFull.end_date}T23:59:59`).toISOString() : null;
    const { error } = await supabase.from("cohort_join_links").insert({
      tenant_id: tenant.id, cohort_id: linkCohort, token,
      expires_at: finalExpiry,
      max_uses: linkMaxUses ? Number(linkMaxUses) : null,
      created_by: user.id,
    });
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    setGeneratedLink(`${window.location.protocol}//${window.location.host}/join/${token}`);
  };

  const onCsvFile = async (file: File) => {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    const [header, ...body] = lines;
    const cols = header.toLowerCase().split(",").map((s) => s.trim());
    const emailIdx = cols.indexOf("email");
    const fnameIdx = cols.findIndex((c) => c === "first_name" || c === "first name");
    const lnameIdx = cols.findIndex((c) => c === "last_name" || c === "last name");
    if (emailIdx < 0) { toast({ title: "CSV must include an email column", variant: "destructive" }); return; }
    if (body.length > 500) { toast({ title: "Max 500 rows per upload", variant: "destructive" }); return; }
    const seen = new Set<string>();
    const rows = body.map((ln) => {
      const cells = ln.split(",").map((s) => s.trim());
      const email = (cells[emailIdx] || "").toLowerCase();
      const fn = [cells[fnameIdx], cells[lnameIdx]].filter(Boolean).join(" ").trim();
      let valid = true; let reason: string | undefined;
      if (!EMAIL_RE.test(email)) { valid = false; reason = "Invalid email"; }
      else if (seen.has(email)) { valid = false; reason = "Duplicate"; }
      seen.add(email);
      return { email, full_name: fn, valid, reason };
    });
    setCsvRows(rows);
  };

  const removeFlagged = () => setCsvRows((r) => r.filter((x) => x.valid));

  const importCsv = async () => {
    if (!tenant || !user) return;
    const valid = csvRows.filter((r) => r.valid);
    if (!valid.length) { toast({ title: "No valid rows", variant: "destructive" }); return; }
    const rows = valid.map((r) => ({
      tenant_id: tenant.id, cohort_id: csvCohort || null, email: r.email, full_name: r.full_name || null,
      token: randomToken(), invited_by: user.id, status: "pending",
    }));
    const { error } = await supabase.from("corporate_invitations").insert(rows);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: `Imported ${rows.length} trainees` });
    setCsvOpen(false); setCsvRows([]); setCsvCohort("");
    load();
  };

  const downloadTemplate = () => {
    const csv = "first_name,last_name,email,department\nJane,Doe,jane@example.com,Sales\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "trainees-template.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  // Row actions
  const openProgress = async (t: Trainee) => {
    setProgressTrainee(t);
    const courseIds = Array.from(new Set(t.cohorts.flatMap((c) =>
      [] as string[] // course list fetched below
    )));
    void courseIds;
    const { data: cc } = await supabase
      .from("cohort_courses").select("course_id, courses(title)").in("cohort_id", t.cohorts.map((c) => c.id));
    const cIds = (cc ?? []).map((x: any) => x.course_id);
    const [{ data: ens }, { data: certs }] = await Promise.all([
      cIds.length ? supabase.from("enrollments").select("course_id, completed_at, last_accessed_at").eq("user_id", t.user_id).in("course_id", cIds) : Promise.resolve({ data: [] as any[] }),
      supabase.from("certificates").select("course_id, issued_at").eq("user_id", t.user_id),
    ]);
    const enMap = new Map((ens ?? []).map((e: any) => [e.course_id, e]));
    const certMap = new Map((certs ?? []).map((c: any) => [c.course_id, c.issued_at]));
    setProgressData((cc ?? []).map((row: any) => ({
      title: row.courses?.title ?? "Course",
      completed: !!enMap.get(row.course_id)?.completed_at,
      last_accessed: enMap.get(row.course_id)?.last_accessed_at ?? null,
      certified: !!certMap.get(row.course_id),
    })));
  };

  const moveToCohort = async () => {
    if (!moveTarget || !moveCohort) return;
    // Remove from current cohorts in this tenant + add to new
    const cohortIds = moveTarget.cohorts.map((c) => c.id);
    if (cohortIds.length) {
      await supabase.from("cohort_members").delete().eq("user_id", moveTarget.user_id).in("cohort_id", cohortIds);
    }
    const { error } = await supabase.from("cohort_members").insert({ user_id: moveTarget.user_id, cohort_id: moveCohort });
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Trainee moved" });
    setMoveTarget(null); setMoveCohort(""); load();
  };

  const suspend = async (t: Trainee) => {
    const { error } = await supabase.from("profiles").update({ is_suspended: !t.is_suspended }).eq("user_id", t.user_id);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: t.is_suspended ? "Access restored" : "Trainee suspended" });
    load();
  };

  const removeFromTenant = async (t: Trainee) => {
    if (!tenant) return;
    if (!confirm(`Remove ${t.full_name || "this trainee"} from ${tenant.name}? Their personal account stays intact.`)) return;
    const cohortIds = t.cohorts.map((c) => c.id);
    if (cohortIds.length) await supabase.from("cohort_members").delete().eq("user_id", t.user_id).in("cohort_id", cohortIds);
    await supabase.from("user_roles").delete().eq("user_id", t.user_id).eq("tenant_id", tenant.id).eq("role", "student");
    await supabase.from("profiles").update({ tenant_id: null }).eq("user_id", t.user_id);
    toast({ title: "Trainee removed from tenant" });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Trainees</h1>
          <p className="text-sm text-muted-foreground">All learners across cohorts in {tenant?.name}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild><Button><Mail className="mr-2 h-4 w-4" /> Invite by email</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Invite trainees by email</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Cohort</Label>
                  <Select value={inviteCohort} onValueChange={setInviteCohort}>
                    <SelectTrigger><SelectValue placeholder="Select a cohort" /></SelectTrigger>
                    <SelectContent>{cohorts.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Emails (comma or newline separated)</Label>
                  <Textarea rows={6} value={inviteEmails} onChange={(e) => setInviteEmails(e.target.value)}
                            placeholder="jane@safaricom.co.ke, john@safaricom.co.ke" />
                  <p className="mt-1 text-xs text-muted-foreground">Invalid emails and duplicates will be skipped.</p>
                </div>
              </div>
              <DialogFooter><Button onClick={sendInvitations}>Send invitations</Button></DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={linkOpen} onOpenChange={(o) => { setLinkOpen(o); if (!o) setGeneratedLink(null); }}>
            <DialogTrigger asChild><Button variant="outline"><Link2 className="mr-2 h-4 w-4" /> Generate invite link</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Generate join link</DialogTitle></DialogHeader>
              {!generatedLink ? (
                <div className="space-y-3">
                  <div>
                    <Label>Cohort</Label>
                    <Select value={linkCohort} onValueChange={setLinkCohort}>
                      <SelectTrigger><SelectValue placeholder="Select a cohort" /></SelectTrigger>
                      <SelectContent>{cohorts.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Expiry (defaults to cohort end)</Label><Input type="date" value={linkExpiry} onChange={(e) => setLinkExpiry(e.target.value)} /></div>
                    <div><Label>Max uses (optional)</Label><Input type="number" min={1} value={linkMaxUses} onChange={(e) => setLinkMaxUses(e.target.value)} /></div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <Label>Share this link</Label>
                  <div className="flex gap-2">
                    <Input readOnly value={generatedLink} />
                    <Button variant="outline" onClick={() => { navigator.clipboard.writeText(generatedLink); toast({ title: "Copied" }); }}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <a
                    href={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(generatedLink)}`}
                    download="join-link.png" target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                  >
                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(generatedLink)}`} alt="QR code" className="rounded border" />
                  </a>
                  <p className="text-xs text-muted-foreground">Server-side checks (expiry, seat limit, duplicate email) run when the link is opened.</p>
                </div>
              )}
              {!generatedLink && <DialogFooter><Button onClick={generateLink}>Generate link</Button></DialogFooter>}
            </DialogContent>
          </Dialog>

          <Dialog open={csvOpen} onOpenChange={(o) => { setCsvOpen(o); if (!o) setCsvRows([]); }}>
            <DialogTrigger asChild><Button variant="outline"><Upload className="mr-2 h-4 w-4" /> Import CSV</Button></DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader><DialogTitle>Import trainees from CSV</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={downloadTemplate}>Download template</Button>
                  <Input type="file" accept=".csv" onChange={(e) => { const f = e.target.files?.[0]; if (f) onCsvFile(f); }} />
                  {csvRows.some((r) => !r.valid) && (
                    <Button variant="outline" size="sm" onClick={removeFlagged}>Remove flagged rows</Button>
                  )}
                </div>
                {csvRows.length > 0 && (
                  <>
                    <div>
                      <Label>Cohort</Label>
                      <Select value={csvCohort} onValueChange={setCsvCohort}>
                        <SelectTrigger><SelectValue placeholder="Select a cohort" /></SelectTrigger>
                        <SelectContent>{cohorts.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="max-h-64 overflow-y-auto rounded border">
                      <Table>
                        <TableHeader><TableRow><TableHead>Email</TableHead><TableHead>Name</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {csvRows.map((r, i) => (
                            <TableRow key={i} className={r.valid ? "" : "bg-destructive/10"}>
                              <TableCell className="text-xs">{r.email}</TableCell>
                              <TableCell className="text-xs">{r.full_name}</TableCell>
                              <TableCell className="text-xs">{r.valid ? <Badge variant="secondary">OK</Badge> : <Badge variant="destructive">{r.reason}</Badge>}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </div>
              <DialogFooter><Button onClick={importCsv} disabled={!csvRows.some((r) => r.valid)}>Send invitations</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle>Trainees ({filtered.length})</CardTitle>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <div className="relative w-48">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="pl-8" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <Select value={cohortFilter} onValueChange={setCohortFilter}>
                <SelectTrigger className="w-36"><SelectValue placeholder="Cohort" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All cohorts</SelectItem>
                  {cohorts.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
                <SelectTrigger className="w-32"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
              <Select value={rangeFilter} onValueChange={(v) => setRangeFilter(v as RangeFilter)}>
                <SelectTrigger className="w-36"><SelectValue placeholder="Completion" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any completion</SelectItem>
                  <SelectItem value="lt30">Under 30%</SelectItem>
                  <SelectItem value="30_70">30–70%</SelectItem>
                  <SelectItem value="gt70">Over 70%</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">{[1,2,3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {trainees.length === 0 ? "No trainees yet — invite some to get started." : "No trainees match your filters."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead><TableHead>Cohorts</TableHead>
                    <TableHead className="min-w-[140px]">Completion</TableHead>
                    <TableHead>Last activity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((t) => (
                    <TableRow key={t.user_id}>
                      <TableCell className="font-medium">{t.full_name || <span className="text-muted-foreground">Unnamed</span>}</TableCell>
                      <TableCell>{t.cohorts.length ? t.cohorts.map((c) => <Badge key={c.id} variant="secondary" className="mr-1">{c.name}</Badge>) : <span className="text-muted-foreground">—</span>}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={t.completion} className="h-2 w-20" />
                          <span className="text-xs tabular-nums text-muted-foreground">{t.completion}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{t.last_login ? new Date(t.last_login).toLocaleDateString() : "Never"}</TableCell>
                      <TableCell>
                        {t.is_suspended ? <Badge variant="destructive">Suspended</Badge> : <Badge variant="default">Active</Badge>}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openProgress(t)}><Eye className="mr-2 h-4 w-4" /> View progress</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setMoveTarget(t); setMoveCohort(""); }}><ArrowRightLeft className="mr-2 h-4 w-4" /> Move to cohort</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => suspend(t)}><Ban className="mr-2 h-4 w-4" /> {t.is_suspended ? "Restore access" : "Suspend access"}</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive" onClick={() => removeFromTenant(t)}><Trash2 className="mr-2 h-4 w-4" /> Remove from tenant</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {invitations.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Pending invitations ({invitations.filter((i) => i.status === "pending").length})</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Email</TableHead><TableHead>Status</TableHead><TableHead>Sent</TableHead></TableRow></TableHeader>
              <TableBody>
                {invitations.slice(0, 20).map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell>{inv.email}</TableCell>
                    <TableCell><Badge variant={inv.status === "pending" ? "secondary" : "outline"}>{inv.status}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(inv.created_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Progress drawer */}
      <Sheet open={!!progressTrainee} onOpenChange={(o) => { if (!o) { setProgressTrainee(null); setProgressData([]); } }}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader><SheetTitle>{progressTrainee?.full_name || "Trainee"} progress</SheetTitle></SheetHeader>
          <div className="mt-4 space-y-3">
            {progressData.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No assigned courses.</p>
            ) : progressData.map((p, i) => (
              <div key={i} className="rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{p.title}</span>
                  {p.completed ? <Badge>Completed</Badge> : <Badge variant="secondary">In progress</Badge>}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Last accessed: {p.last_accessed ? new Date(p.last_accessed).toLocaleDateString() : "Never"}
                  {p.certified && " · Certificate issued"}
                </p>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      {/* Move to cohort */}
      <Dialog open={!!moveTarget} onOpenChange={(o) => { if (!o) setMoveTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Move {moveTarget?.full_name || "trainee"}</DialogTitle></DialogHeader>
          <Label>Target cohort</Label>
          <Select value={moveCohort} onValueChange={setMoveCohort}>
            <SelectTrigger><SelectValue placeholder="Select a cohort" /></SelectTrigger>
            <SelectContent>
              {cohorts.filter((c) => !moveTarget?.cohorts.some((x) => x.id === c.id)).map((c) =>
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Removes from current cohorts and adds to the selected one.</p>
          <DialogFooter><Button onClick={moveToCohort} disabled={!moveCohort}>Move trainee</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      {tenant && <PendingInvitationsEnhanced tenantId={tenant.id} />}
    </div>
  );
};

export default InstitutionTrainees;
