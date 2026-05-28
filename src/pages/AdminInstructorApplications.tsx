import { useEffect, useState } from "react";
import { logAudit } from "@/lib/auditLog";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { PageLoading } from "@/components/ui/skeletons";
import { Search, CheckCircle2, XCircle, Eye } from "@/components/icons";

interface Application {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  expertise: string | null;
  course_title: string;
  course_description: string;
  experience: string | null;
  status: string;
  review_note: string | null;
  reviewed_at: string | null;
  created_at: string;
}

const STATUS_TABS = ["pending", "approved", "rejected"] as const;

const AdminInstructorApplications = () => {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<(typeof STATUS_TABS)[number]>("pending");

  const [viewing, setViewing] = useState<Application | null>(null);
  const [approving, setApproving] = useState<Application | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const [rejecting, setRejecting] = useState<Application | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("instructor_applications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast({ title: "Failed to load", description: error.message, variant: "destructive" });
    setApps((data as Application[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = apps.filter(
    (a) =>
      a.status === tab &&
      (a.full_name + a.email + a.course_title).toLowerCase().includes(search.toLowerCase())
  );

  const counts = {
    pending: apps.filter((a) => a.status === "pending").length,
    approved: apps.filter((a) => a.status === "approved").length,
    rejected: apps.filter((a) => a.status === "rejected").length,
  };

  const handleApprove = async () => {
    if (!approving) return;
    if (password.length < 8) {
      toast({ title: "Password too short", description: "Use at least 8 characters.", variant: "destructive" });
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("admin-instructor-manage", {
      body: { action: "approve_application", application_id: approving.id, password },
    });
    setBusy(false);
    if (error || (data as any)?.error) {
      toast({ title: "Approval failed", description: (data as any)?.error || error?.message, variant: "destructive" });
      return;
    }
    logAudit("instructor_application.approved", { targetType: "instructor_application", targetId: approving.id, targetLabel: approving.full_name, metadata: { email: approving.email } });
    toast({ title: "Approved", description: `${approving.full_name} now has an instructor account. Credentials emailed.` });
    setApproving(null);
    setPassword("");
    load();
  };

  const handleReject = async () => {
    if (!rejecting) return;
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("admin-instructor-manage", {
      body: { action: "reject_application", application_id: rejecting.id, note: rejectNote.trim() || null },
    });
    setBusy(false);
    if (error || (data as any)?.error) {
      toast({ title: "Failed", description: (data as any)?.error || error?.message, variant: "destructive" });
      return;
    }
    logAudit("instructor_application.rejected", { targetType: "instructor_application", targetId: rejecting.id, targetLabel: rejecting.full_name, metadata: { email: rejecting.email, note: rejectNote.trim() || null } });
    toast({ title: "Application rejected" });
    setRejecting(null);
    setRejectNote("");
    load();
  };

  if (loading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Instructor Applications</h1>
        <p className="text-sm text-muted-foreground">
          Review course proposals from prospective instructors. Approve to create their account and email login credentials.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((s) => (
          <Button
            key={s}
            variant={tab === s ? "default" : "outline"}
            size="sm"
            onClick={() => setTab(s)}
            className="capitalize"
          >
            {s} <Badge variant="secondary" className="ml-2">{counts[s]}</Badge>
          </Button>
        ))}
        <div className="relative ml-auto w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search name, email, course..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-4 font-medium text-muted-foreground">Applicant</th>
                  <th className="p-4 font-medium text-muted-foreground">Proposed course</th>
                  <th className="p-4 font-medium text-muted-foreground">Submitted</th>
                  <th className="p-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                    <td className="p-4">
                      <p className="font-medium">{a.full_name}</p>
                      <p className="text-xs text-muted-foreground">{a.email}</p>
                      {a.expertise && <p className="text-xs text-muted-foreground">{a.expertise}</p>}
                    </td>
                    <td className="p-4">
                      <p className="font-medium line-clamp-1 max-w-md">{a.course_title}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2 max-w-md">{a.course_description}</p>
                    </td>
                    <td className="p-4 text-muted-foreground">{new Date(a.created_at).toLocaleDateString()}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewing(a)} title="View">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {a.status === "pending" && (
                          <>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-success" onClick={() => setApproving(a)} title="Approve">
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setRejecting(a)} title="Reject">
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No {tab} applications</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* View */}
      <Dialog open={!!viewing} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewing?.course_title}</DialogTitle>
            <DialogDescription>Application from {viewing?.full_name} ({viewing?.email})</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="space-y-3 text-sm">
              {viewing.phone && <p><span className="font-medium">Phone:</span> {viewing.phone}</p>}
              {viewing.expertise && <p><span className="font-medium">Expertise:</span> {viewing.expertise}</p>}
              <div>
                <p className="font-medium mb-1">Course description</p>
                <p className="whitespace-pre-wrap text-muted-foreground">{viewing.course_description}</p>
              </div>
              {viewing.experience && (
                <div>
                  <p className="font-medium mb-1">Experience</p>
                  <p className="whitespace-pre-wrap text-muted-foreground">{viewing.experience}</p>
                </div>
              )}
              {viewing.review_note && (
                <div>
                  <p className="font-medium mb-1">Review note</p>
                  <p className="text-muted-foreground">{viewing.review_note}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve */}
      <Dialog open={!!approving} onOpenChange={() => { setApproving(null); setPassword(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve application</DialogTitle>
            <DialogDescription>
              This creates an instructor account for <strong>{approving?.full_name}</strong> ({approving?.email}) and emails them the credentials.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Temporary password</Label>
              <Input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" />
              <p className="text-xs text-muted-foreground mt-1">They'll be prompted to change it after first sign-in.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproving(null)} disabled={busy}>Cancel</Button>
            <Button onClick={handleApprove} disabled={busy}>{busy ? "Approving..." : "Approve & send credentials"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject */}
      <Dialog open={!!rejecting} onOpenChange={() => { setRejecting(null); setRejectNote(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject application</DialogTitle>
            <DialogDescription>Optionally add an internal note explaining why.</DialogDescription>
          </DialogHeader>
          <Textarea rows={3} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Reason (internal)" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)} disabled={busy}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={busy}>{busy ? "Rejecting..." : "Reject"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminInstructorApplications;
