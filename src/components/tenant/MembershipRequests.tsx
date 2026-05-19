import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { PageLoading } from "@/components/ui/skeletons";
import { Check, X, Clock, UsersRound } from "@/components/icons";

interface Tenant {
  id: string;
  name: string;
  seat_limit: number;
  beneficiary_label?: string;
}

type Status = "pending" | "approved" | "rejected" | "waitlist";

interface RequestRow {
  id: string;
  tenant_id: string;
  user_id: string | null;
  email: string;
  full_name: string;
  phone: string | null;
  department: string | null;
  message: string | null;
  status: Status;
  cohort_id: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  created_at: string;
}

interface Cohort { id: string; name: string }

interface Props { tenant: Tenant }

export default function MembershipRequests({ tenant }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [seatsUsed, setSeatsUsed] = useState(0);
  const [tab, setTab] = useState<Status>("pending");
  const [busy, setBusy] = useState<string | null>(null);
  const [rejectFor, setRejectFor] = useState<RequestRow | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const beneficiary = tenant.beneficiary_label || "Trainee";

  const load = useCallback(async () => {
    setLoading(true);
    const [reqRes, cohRes, seatRes] = await Promise.all([
      supabase.from("tenant_signup_requests").select("*").eq("tenant_id", tenant.id).order("created_at", { ascending: false }),
      supabase.from("cohorts").select("id, name").eq("tenant_id", tenant.id).is("archived_at", null).order("start_date", { ascending: false }),
      supabase.rpc("tenant_seat_usage", { _tenant_id: tenant.id }),
    ]);
    setRows((reqRes.data ?? []) as RequestRow[]);
    setCohorts((cohRes.data ?? []) as Cohort[]);
    setSeatsUsed(typeof seatRes.data === "number" ? seatRes.data : 0);
    setLoading(false);
  }, [tenant.id]);

  useEffect(() => { load(); }, [load]);

  const seatsAvailable = Math.max(0, tenant.seat_limit - seatsUsed);
  const seatsPct = tenant.seat_limit > 0 ? Math.min(100, Math.round((seatsUsed / tenant.seat_limit) * 100)) : 0;

  const handleApprove = async (row: RequestRow, cohortId: string | null) => {
    if (!row.user_id) {
      toast({ title: "Cannot approve yet", description: "Applicant hasn't confirmed their email / completed account creation.", variant: "destructive" });
      return;
    }
    setBusy(row.id);
    const overLimit = seatsAvailable <= 0;
    const newStatus: Status = overLimit ? "waitlist" : "approved";

    // 1. Update request row
    const { error: upErr } = await supabase
      .from("tenant_signup_requests")
      .update({
        status: newStatus,
        cohort_id: cohortId,
        reviewed_by: user?.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    if (upErr) { setBusy(null); toast({ title: "Update failed", description: upErr.message, variant: "destructive" }); return; }

    if (newStatus === "waitlist") {
      setBusy(null);
      toast({ title: "Added to waitlist", description: `Seat limit reached (${seatsUsed}/${tenant.seat_limit}). Approve again after upgrading or freeing a seat.` });
      load();
      return;
    }

    // 2. Stamp tenant_id on profile
    await supabase.from("profiles").update({ tenant_id: tenant.id }).eq("user_id", row.user_id);

    // 3. Optional cohort assignment (also enforces seat limit at DB level)
    if (cohortId) {
      const { error: cmErr } = await supabase
        .from("cohort_members")
        .insert({ cohort_id: cohortId, user_id: row.user_id });
      if (cmErr && !cmErr.message.includes("duplicate")) {
        toast({ title: "Cohort assignment failed", description: cmErr.message, variant: "destructive" });
      }
    }

    // 4. Notify applicant
    await supabase.from("notifications").insert({
      user_id: row.user_id,
      type: "general",
      title: `Welcome to ${tenant.name}`,
      message: `Your request to join ${tenant.name} has been approved.${cohortId ? " You've been assigned to a cohort." : ""}`,
      link: "/trainee/dashboard",
    });

    setBusy(null);
    toast({ title: "Approved", description: `${row.full_name} has been added.` });
    load();
  };

  const handleReject = async () => {
    if (!rejectFor) return;
    setBusy(rejectFor.id);
    await supabase
      .from("tenant_signup_requests")
      .update({
        status: "rejected",
        review_note: rejectNote || null,
        reviewed_by: user?.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", rejectFor.id);
    if (rejectFor.user_id) {
      await supabase.from("notifications").insert({
        user_id: rejectFor.user_id,
        type: "general",
        title: `Request declined`,
        message: `Your request to join ${tenant.name} was declined.${rejectNote ? ` Reason: ${rejectNote}` : ""}`,
      });
    }
    setBusy(null);
    setRejectFor(null);
    setRejectNote("");
    toast({ title: "Request rejected" });
    load();
  };

  if (loading) return <PageLoading />;

  const filtered = rows.filter((r) => r.status === tab);
  const counts = {
    pending: rows.filter((r) => r.status === "pending").length,
    waitlist: rows.filter((r) => r.status === "waitlist").length,
    approved: rows.filter((r) => r.status === "approved").length,
    rejected: rows.filter((r) => r.status === "rejected").length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Membership Requests</h1>
        <p className="text-sm text-muted-foreground">People who signed up on your subdomain and are waiting for approval.</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <UsersRound className="h-4 w-4" /> Seat usage
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold">{seatsUsed}<span className="text-sm font-normal text-muted-foreground"> / {tenant.seat_limit}</span></span>
            <span className="text-xs text-muted-foreground">{seatsAvailable} seat{seatsAvailable === 1 ? "" : "s"} available</span>
          </div>
          <Progress value={seatsPct} />
          {seatsAvailable === 0 && (
            <p className="text-xs text-destructive">Seat limit reached. New approvals will move to waitlist until you upgrade or free a seat.</p>
          )}
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={(v) => setTab(v as Status)}>
        <TabsList>
          <TabsTrigger value="pending">Pending {counts.pending > 0 && <Badge variant="secondary" className="ml-2">{counts.pending}</Badge>}</TabsTrigger>
          <TabsTrigger value="waitlist">Waitlist {counts.waitlist > 0 && <Badge variant="secondary" className="ml-2">{counts.waitlist}</Badge>}</TabsTrigger>
          <TabsTrigger value="approved">Approved <Badge variant="outline" className="ml-2">{counts.approved}</Badge></TabsTrigger>
          <TabsTrigger value="rejected">Rejected <Badge variant="outline" className="ml-2">{counts.rejected}</Badge></TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          <Card>
            <CardContent className="p-0">
              {filtered.length === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  <Clock className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  No {tab} requests.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Submitted</TableHead>
                      {(tab === "pending" || tab === "waitlist") && <TableHead className="w-[340px]">Action</TableHead>}
                      {tab === "rejected" && <TableHead>Reason</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((r) => (
                      <RequestRowItem
                        key={r.id}
                        row={r}
                        tab={tab}
                        cohorts={cohorts}
                        busy={busy === r.id}
                        beneficiary={beneficiary}
                        onApprove={handleApprove}
                        onReject={() => setRejectFor(r)}
                      />
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!rejectFor} onOpenChange={(v) => !v && setRejectFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject request</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Rejecting <span className="font-medium text-foreground">{rejectFor?.full_name}</span>. They'll be notified.
          </p>
          <Textarea
            placeholder="Optional reason (visible to the applicant)"
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectFor(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={busy === rejectFor?.id}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RequestRowItem({
  row, tab, cohorts, busy, beneficiary, onApprove, onReject,
}: {
  row: RequestRow;
  tab: Status;
  cohorts: Cohort[];
  busy: boolean;
  beneficiary: string;
  onApprove: (row: RequestRow, cohortId: string | null) => void;
  onReject: () => void;
}) {
  const [cohortId, setCohortId] = useState<string>("none");
  return (
    <TableRow>
      <TableCell className="font-medium">{row.full_name}</TableCell>
      <TableCell className="text-sm">{row.email}</TableCell>
      <TableCell className="text-sm text-muted-foreground">{row.department || " "}</TableCell>
      <TableCell className="text-xs text-muted-foreground">{new Date(row.created_at).toLocaleDateString()}</TableCell>
      {(tab === "pending" || tab === "waitlist") && (
        <TableCell>
          <div className="flex items-center gap-2">
            <Select value={cohortId} onValueChange={setCohortId}>
              <SelectTrigger className="h-9 w-[160px]">
                <SelectValue placeholder="Cohort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No cohort</SelectItem>
                {cohorts.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" disabled={busy} onClick={() => onApprove(row, cohortId === "none" ? null : cohortId)}>
              <Check className="h-4 w-4 mr-1" /> Approve
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={onReject}>
              <X className="h-4 w-4 mr-1" /> Reject
            </Button>
          </div>
        </TableCell>
      )}
      {tab === "rejected" && (
        <TableCell className="text-sm text-muted-foreground">{row.review_note || " "}</TableCell>
      )}
    </TableRow>
  );
}
