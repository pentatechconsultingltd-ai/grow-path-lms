import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, Link2, Upload, Copy, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/contexts/TenantContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

interface Trainee { user_id: string; full_name: string | null; email?: string; cohorts: string[]; }
interface Cohort { id: string; name: string; seat_limit: number; }
interface Invitation { id: string; email: string; status: string; created_at: string; cohort_id: string | null; }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const randomToken = (n = 24) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(n))).map((x) => chars[x % chars.length]).join("");
};

const TenantAdminTrainees = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const [trainees, setTrainees] = useState<Trainee[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Invite by email modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmails, setInviteEmails] = useState("");
  const [inviteCohort, setInviteCohort] = useState<string>("");

  // Join link modal
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkCohort, setLinkCohort] = useState<string>("");
  const [linkExpiry, setLinkExpiry] = useState("");
  const [linkMaxUses, setLinkMaxUses] = useState<string>("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);

  // CSV modal
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<{ email: string; full_name: string; valid: boolean; reason?: string }[]>([]);
  const [csvCohort, setCsvCohort] = useState<string>("");

  const load = async () => {
    if (!tenant) return;
    setLoading(true);
    const [{ data: roles }, { data: cohortRows }, { data: invs }] = await Promise.all([
      supabase.from("user_roles").select("user_id").eq("tenant_id", tenant.id).eq("role", "student"),
      supabase.from("cohorts").select("id, name, seat_limit").eq("tenant_id", tenant.id).is("archived_at", null),
      supabase.from("corporate_invitations").select("id, email, status, created_at, cohort_id").eq("tenant_id", tenant.id).order("created_at", { ascending: false }),
    ]);
    const userIds = (roles ?? []).map((r: any) => r.user_id);
    const [{ data: profs }, { data: members }] = await Promise.all([
      userIds.length ? supabase.from("profiles").select("user_id, full_name").in("user_id", userIds) : Promise.resolve({ data: [] as any[] }),
      userIds.length ? supabase.from("cohort_members").select("user_id, cohort_id").in("user_id", userIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    const cohortMap = new Map((cohortRows ?? []).map((c: any) => [c.id, c.name]));
    const memMap = new Map<string, string[]>();
    (members ?? []).forEach((m: any) => {
      const arr = memMap.get(m.user_id) ?? [];
      const name = cohortMap.get(m.cohort_id);
      if (name) arr.push(name);
      memMap.set(m.user_id, arr);
    });
    const profMap = new Map((profs ?? []).map((p: any) => [p.user_id, p.full_name]));
    setTrainees(userIds.map((uid) => ({
      user_id: uid,
      full_name: profMap.get(uid) ?? null,
      cohorts: memMap.get(uid) ?? [],
    })));
    setCohorts((cohortRows ?? []) as Cohort[]);
    setInvitations((invs ?? []) as Invitation[]);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [tenant?.id]);

  const filtered = trainees.filter((t) =>
    !search || (t.full_name ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const sendInvitations = async () => {
    if (!tenant || !user) return;
    const emails = Array.from(new Set(inviteEmails.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean)));
    const valid = emails.filter((e) => EMAIL_RE.test(e));
    if (!valid.length) { toast({ title: "No valid emails", variant: "destructive" }); return; }
    const rows = valid.map((email) => ({
      tenant_id: tenant.id, cohort_id: inviteCohort || null, email,
      token: randomToken(), invited_by: user.id, status: "pending",
    }));
    const { error } = await supabase.from("corporate_invitations").insert(rows);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: `Invited ${rows.length} trainees`, description: "Invitation links generated. Email delivery wires up later." });
    setInviteOpen(false); setInviteEmails(""); setInviteCohort("");
    load();
  };

  const generateLink = async () => {
    if (!tenant || !user || !linkCohort) { toast({ title: "Pick a cohort", variant: "destructive" }); return; }
    const token = randomToken(8);
    const { error } = await supabase.from("cohort_join_links").insert({
      tenant_id: tenant.id, cohort_id: linkCohort, token,
      expires_at: linkExpiry ? new Date(linkExpiry).toISOString() : null,
      max_uses: linkMaxUses ? Number(linkMaxUses) : null,
      created_by: user.id,
    });
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    const host = typeof window !== "undefined" ? window.location.host : `${tenant.slug}.cloudproject.click`;
    setGeneratedLink(`${window.location.protocol}//${host}/join/${token}`);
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
                    <div><Label>Expiry (optional)</Label><Input type="date" value={linkExpiry} onChange={(e) => setLinkExpiry(e.target.value)} /></div>
                    <div><Label>Max uses (optional)</Label><Input type="number" min={1} value={linkMaxUses} onChange={(e) => setLinkMaxUses(e.target.value)} /></div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Share this link</Label>
                  <div className="flex gap-2">
                    <Input readOnly value={generatedLink} />
                    <Button variant="outline" onClick={() => { navigator.clipboard.writeText(generatedLink); toast({ title: "Copied" }); }}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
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
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={downloadTemplate}>Download template</Button>
                  <Input type="file" accept=".csv" onChange={(e) => { const f = e.target.files?.[0]; if (f) onCsvFile(f); }} />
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Trainees ({trainees.length})</CardTitle>
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input className="pl-8" placeholder="Search trainees" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">{[1,2,3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {trainees.length === 0 ? "No trainees yet — invite some to get started." : "No trainees match your search."}
            </div>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Cohorts</TableHead></TableRow></TableHeader>
              <TableBody>
                {filtered.map((t) => (
                  <TableRow key={t.user_id}>
                    <TableCell>{t.full_name || <span className="text-muted-foreground">Unnamed</span>}</TableCell>
                    <TableCell>{t.cohorts.length ? t.cohorts.map((c, i) => <Badge key={i} variant="secondary" className="mr-1">{c}</Badge>) : <span className="text-muted-foreground">—</span>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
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
    </div>
  );
};

export default TenantAdminTrainees;
