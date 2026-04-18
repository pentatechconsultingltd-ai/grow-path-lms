import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, Mail, RefreshCw, Trash2, UserPlus, Upload, FileSpreadsheet, Loader2 } from "lucide-react";
import { InvitationAnalytics } from "@/components/admin/InvitationAnalytics";
import { InviterBreakdown } from "@/components/admin/InviterBreakdown";

interface Invitation {
  id: string;
  email: string;
  full_name: string;
  token: string;
  status: string;
  expires_at: string;
  created_at: string;
  accepted_at?: string | null;
  course_ids: string[];
  institution_id: string | null;
  invited_by: string;
}

const AdminInvitations = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [institutions, setInstitutions] = useState<{ id: string; name: string }[]>([]);
  const [inviters, setInviters] = useState<{ user_id: string; full_name: string | null }[]>([]);
  const [inviterRoles, setInviterRoles] = useState<Record<string, "admin" | "instructor" | undefined>>({});
  const [inviterFilter, setInviterFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkResult, setBulkResult] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ full_name: "", email: "", institution_id: "", course_ids: [] as string[] });

  const load = async () => {
    const [inv, cs, ins] = await Promise.all([
      supabase.from("student_invitations").select("*").order("created_at", { ascending: false }),
      supabase.from("courses").select("id, title").eq("is_published", true),
      supabase.from("institutions").select("id, name"),
    ]);
    const invList = (inv.data as Invitation[]) ?? [];
    setInvitations(invList);
    setCourses(cs.data ?? []);
    setInstitutions(ins.data ?? []);

    // Load inviter profiles + roles
    const inviterIds = Array.from(new Set(invList.map((i) => i.invited_by).filter(Boolean)));
    if (inviterIds.length) {
      const [profs, roles] = await Promise.all([
        supabase.from("profiles").select("user_id, full_name").in("user_id", inviterIds),
        supabase.from("user_roles").select("user_id, role").in("user_id", inviterIds),
      ]);
      setInviters(profs.data ?? []);
      const roleMap: Record<string, "admin" | "instructor" | undefined> = {};
      for (const r of roles.data ?? []) {
        // admin takes precedence
        if (r.role === "admin") roleMap[r.user_id] = "admin";
        else if (r.role === "instructor" && roleMap[r.user_id] !== "admin") roleMap[r.user_id] = "instructor";
      }
      setInviterRoles(roleMap);
    }
  };
  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!form.full_name || !form.email || !user) {
      toast({ title: "Missing fields", description: "Name and email are required", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("accept-invitation?action=create", {
      body: {
        full_name: form.full_name,
        email: form.email,
        institution_id: form.institution_id || null,
        course_ids: form.course_ids,
      },
    });
    setLoading(false);
    if (error || data?.error) {
      toast({ title: "Failed", description: data?.error ?? error?.message, variant: "destructive" });
      return;
    }
    toast({ title: "Invitation sent ✉️", description: `Email queued to ${form.email}` });
    setOpen(false);
    setForm({ full_name: "", email: "", institution_id: "", course_ids: [] });
    load();
  };

  const handleResend = async (id: string, email: string) => {
    const { data, error } = await supabase.functions.invoke("accept-invitation?action=resend", { body: { id } });
    if (error || data?.error) {
      toast({ title: "Resend failed", description: data?.error ?? error?.message, variant: "destructive" });
      return;
    }
    toast({ title: "Invitation resent ✉️", description: `New email sent to ${email}` });
    load();
  };

  const copyLink = async (token: string) => {
    const link = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(link);
    toast({ title: "Link copied", description: link });
  };

  const remove = async (id: string) => {
    await supabase.from("student_invitations").delete().eq("id", id);
    toast({ title: "Invitation deleted" });
    load();
  };

  // -------- CSV bulk upload --------
  const parseCsv = (text: string) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return [];
    const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const idx = (k: string) => header.indexOf(k);
    const iName = idx("name"), iEmail = idx("email"), iCourses = idx("course_titles"), iInst = idx("institution_name");
    if (iName === -1 || iEmail === -1) throw new Error("CSV must include 'name' and 'email' columns");
    return lines.slice(1).map((line) => {
      // Simple CSV parsing supporting quotes
      const cells: string[] = [];
      let cur = "", inQ = false;
      for (const ch of line) {
        if (ch === '"') inQ = !inQ;
        else if (ch === "," && !inQ) { cells.push(cur); cur = ""; }
        else cur += ch;
      }
      cells.push(cur);
      const courseTitles = iCourses >= 0 && cells[iCourses]
        ? cells[iCourses].split(/[;|]/).map((s) => s.trim()).filter(Boolean) : [];
      return {
        full_name: cells[iName]?.trim() ?? "",
        email: cells[iEmail]?.trim() ?? "",
        course_titles: courseTitles,
        institution_name: iInst >= 0 ? cells[iInst]?.trim() : undefined,
      };
    });
  };

  const handleBulkUpload = async (file: File) => {
    if (!user) return;
    setBulkLoading(true);
    setBulkResult(null);
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (!rows.length) throw new Error("No rows found in CSV");

      const { data, error } = await supabase.functions.invoke("accept-invitation?action=bulk", {
        body: { rows },
      });
      if (error || data?.error) throw new Error(data?.error ?? error?.message);
      setBulkResult(data.results);
      toast({
        title: "Bulk upload complete 🎉",
        description: `${data.results.success} sent · ${data.results.skipped} skipped · ${data.results.failed} failed`,
      });
      load();
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    } finally {
      setBulkLoading(false);
    }
  };

  const downloadSample = () => {
    const sample = `name,email,course_titles,institution_name
Jane Doe,jane@example.com,Intro to Web Development;Advanced React,Acme Academy
John Smith,john@example.com,Intro to Web Development,
`;
    const blob = new Blob([sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "invitations-sample.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const statusVariant = (s: string): any => s === "accepted" ? "default" : s === "pending" ? "secondary" : "destructive";

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Student Invitations</h1>
          <p className="text-muted-foreground">Invite students individually or via CSV. Emails are sent automatically.</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={bulkOpen} onOpenChange={(v) => { setBulkOpen(v); if (!v) setBulkResult(null); }}>
            <DialogTrigger asChild>
              <Button variant="outline"><Upload className="h-4 w-4 mr-2" /> Bulk Upload</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Bulk invite via CSV</DialogTitle>
                <DialogDescription>
                  Upload a CSV with columns: <code className="text-xs">name, email, course_titles, institution_name</code>.
                  Use <code className="text-xs">;</code> to separate multiple courses.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <Button variant="ghost" size="sm" onClick={downloadSample}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" /> Download sample CSV
                </Button>
                <div
                  className="border-2 border-dashed rounded-xl p-8 text-center hover:bg-muted/40 cursor-pointer transition"
                  onClick={() => fileRef.current?.click()}
                >
                  {bulkLoading ? (
                    <div className="space-y-2">
                      <Loader2 className="h-6 w-6 mx-auto animate-spin text-primary" />
                      <p className="text-sm text-muted-foreground">Processing & sending emails...</p>
                    </div>
                  ) : (
                    <>
                      <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm font-medium">Click to upload CSV</p>
                      <p className="text-xs text-muted-foreground mt-1">or drag and drop</p>
                    </>
                  )}
                  <input
                    ref={fileRef} type="file" accept=".csv" className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleBulkUpload(e.target.files[0])}
                  />
                </div>
                {bulkResult && (
                  <div className="rounded-lg border p-4 space-y-2 bg-muted/30">
                    <div className="flex justify-between text-sm">
                      <span>✅ Sent</span><span className="font-bold text-primary">{bulkResult.success}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>⏭️ Skipped</span><span className="font-bold">{bulkResult.skipped}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>❌ Failed</span><span className="font-bold text-destructive">{bulkResult.failed}</span>
                    </div>
                    {bulkResult.errors?.length > 0 && (
                      <details className="text-xs mt-2">
                        <summary className="cursor-pointer text-muted-foreground">View details ({bulkResult.errors.length})</summary>
                        <ul className="mt-2 max-h-32 overflow-y-auto space-y-1">
                          {bulkResult.errors.map((e: string, i: number) => <li key={i}>• {e}</li>)}
                        </ul>
                      </details>
                    )}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><UserPlus className="h-4 w-4 mr-2" /> Invite Student</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Invite a student</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Jane Doe" />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jane@example.com" />
                </div>
                <div className="space-y-2">
                  <Label>Institution (optional)</Label>
                  <Select value={form.institution_id} onValueChange={(v) => setForm({ ...form, institution_id: v === "none" ? "" : v })}>
                    <SelectTrigger><SelectValue placeholder="Select institution" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {institutions.map((i) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Assign Courses</Label>
                  <div className="max-h-48 overflow-y-auto rounded-md border p-3 space-y-2">
                    {courses.length === 0 && <p className="text-sm text-muted-foreground">No published courses available</p>}
                    {courses.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={form.course_ids.includes(c.id)}
                          onCheckedChange={(checked) => setForm({
                            ...form,
                            course_ids: checked ? [...form.course_ids, c.id] : form.course_ids.filter((id) => id !== c.id),
                          })}
                        />
                        <span className="text-sm">{c.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <Button onClick={handleCreate} disabled={loading} className="w-full">
                  {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending...</> : <><Mail className="h-4 w-4 mr-2" /> Send Invitation</>}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <InvitationAnalytics invitations={invitations} />

      <InviterBreakdown invitations={invitations} inviters={inviters} inviterRoles={inviterRoles} />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" /> All Invitations
            ({invitations.filter((i) => inviterFilter === "all" || i.invited_by === inviterFilter).length})
          </CardTitle>
          <div className="w-64">
            <Select value={inviterFilter} onValueChange={setInviterFilter}>
              <SelectTrigger><SelectValue placeholder="Filter by inviter" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All inviters</SelectItem>
                {inviters.map((p) => (
                  <SelectItem key={p.user_id} value={p.user_id}>
                    {p.full_name ?? "Unknown"} {inviterRoles[p.user_id] ? `(${inviterRoles[p.user_id]})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Invited By</TableHead>
                  <TableHead>Courses</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations
                  .filter((i) => inviterFilter === "all" || i.invited_by === inviterFilter)
                  .map((inv) => {
                    const expired = new Date(inv.expires_at) < new Date();
                    const effectiveStatus = inv.status === "pending" && expired ? "expired" : inv.status;
                    const inviter = inviters.find((p) => p.user_id === inv.invited_by);
                    const role = inviterRoles[inv.invited_by];
                    return (
                      <TableRow key={inv.id}>
                        <TableCell className="font-medium">{inv.full_name}</TableCell>
                        <TableCell>{inv.email}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="text-sm">{inviter?.full_name ?? "Unknown"}</span>
                            {role && <Badge variant={role === "admin" ? "default" : "secondary"} className="w-fit text-[10px] mt-0.5">{role}</Badge>}
                          </div>
                        </TableCell>
                        <TableCell>{inv.course_ids?.length ?? 0}</TableCell>
                        <TableCell><Badge variant={statusVariant(effectiveStatus)}>{effectiveStatus}</Badge></TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(inv.expires_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end">
                            {inv.status !== "accepted" && (
                              <Button size="sm" variant="ghost" onClick={() => handleResend(inv.id, inv.email)} title="Resend invitation">
                                <RefreshCw className="h-4 w-4" />
                              </Button>
                            )}
                            <Button size="sm" variant="ghost" onClick={() => copyLink(inv.token)} title="Copy link">
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => remove(inv.id)} title="Delete">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                {invitations.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      No invitations yet. Click "Invite Student" or "Bulk Upload" to get started.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminInvitations;
