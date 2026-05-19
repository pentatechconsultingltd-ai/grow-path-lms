import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Inv {
  id: string; email: string; status: string; created_at: string;
  expires_at: string | null; auto_reminder: boolean; accepted_at: string | null;
}

export const PendingInvitationsEnhanced = ({ tenantId }: { tenantId: string }) => {
  const [rows, setRows] = useState<Inv[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoReminder, setAutoReminder] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("corporate_invitations")
      .select("id, email, status, created_at, expires_at, auto_reminder, accepted_at")
      .eq("tenant_id", tenantId).order("created_at", { ascending: false });
    setRows((data ?? []) as Inv[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, [tenantId]);

  const total = rows.length;
  const accepted = rows.filter((r) => r.status === "accepted" || r.accepted_at).length;
  const acceptanceRate = total ? Math.round((accepted / total) * 100) : 0;

  const daysRemaining = (expires: string | null) => {
    if (!expires) return null;
    const days = Math.ceil((new Date(expires).getTime() - Date.now()) / 86400000);
    return days;
  };

  const resend = async (inv: Inv) => {
    const newExpiry = new Date(Date.now() + 7 * 86400000).toISOString();
    const { error } = await supabase.from("corporate_invitations").update({ expires_at: newExpiry, status: "pending" }).eq("id", inv.id);
    if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
    else { toast({ title: `Resent to ${inv.email}` }); load(); }
  };

  const revoke = async (inv: Inv) => {
    const { error } = await supabase.from("corporate_invitations").update({ status: "revoked" }).eq("id", inv.id);
    if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
    else { toast({ title: "Invitation revoked" }); load(); }
  };

  const toggleAutoReminder = async (inv: Inv, value: boolean) => {
    const { error } = await supabase.from("corporate_invitations").update({ auto_reminder: value }).eq("id", inv.id);
    if (!error) { setRows(rows.map((r) => r.id === inv.id ? { ...r, auto_reminder: value } : r)); }
  };

  const pending = rows.filter((r) => r.status === "pending");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Pending invitations</CardTitle>
          <div className="flex items-center gap-4">
            <Badge variant="secondary">Acceptance: {acceptanceRate}%</Badge>
            <TooltipProvider>
              <div className="flex items-center gap-2">
                <Label htmlFor="autorem" className="flex items-center gap-1 text-xs">
                  Auto-remind after 3 days
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" aria-label="What does auto-remind do?" className="text-muted-foreground hover:text-foreground">
                        <Info className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs text-xs">
                      Automatically resends the invitation email to trainees who have not accepted their invitation after 3 days.
                    </TooltipContent>
                  </Tooltip>
                </Label>
                <Switch id="autorem" checked={autoReminder} onCheckedChange={setAutoReminder} />
              </div>
            </TooltipProvider>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-24 w-full" /> : pending.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">No pending invitations.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sent</TableHead>
                <TableHead>Days remaining</TableHead>
                <TableHead>Auto-remind</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pending.map((inv) => {
                const days = daysRemaining(inv.expires_at);
                return (
                  <TableRow key={inv.id}>
                    <TableCell>{inv.email}</TableCell>
                    <TableCell><Badge variant="outline">{inv.status}</Badge></TableCell>
                    <TableCell>{new Date(inv.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {days == null ? " " : days <= 0 ? <Badge variant="destructive">Expired</Badge> :
                        days < 3 ? <span className="text-destructive">{days}d</span> : `${days}d`}
                    </TableCell>
                    <TableCell><Switch checked={inv.auto_reminder} onCheckedChange={(v) => toggleAutoReminder(inv, v)} /></TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button size="sm" variant="outline" onClick={() => resend(inv)}>Resend</Button>
                      <Button size="sm" variant="ghost" onClick={() => revoke(inv)}>Revoke</Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
