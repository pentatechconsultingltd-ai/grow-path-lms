import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, Download, BookPlus } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";

export const QuickActionsPanel = ({ tenantId, basePath }: { tenantId: string; basePath: string }) => {
  const [busy, setBusy] = useState<string | null>(null);

  const sendReminders = async () => {
    setBusy("nudge");
    const { data: cohorts } = await supabase.from("cohorts").select("id").eq("tenant_id", tenantId).is("archived_at", null);
    const cohortIds = (cohorts ?? []).map((c) => c.id);
    const { data: members } = cohortIds.length
      ? await supabase.from("cohort_members").select("user_id").in("cohort_id", cohortIds)
      : { data: [] as any[] };
    const userIds = Array.from(new Set((members ?? []).map((m) => m.user_id)));
    const { data: ens } = userIds.length
      ? await supabase.from("enrollments").select("user_id, completed_at").in("user_id", userIds)
      : { data: [] as any[] };
    const incomplete = userIds.filter((uid) => {
      const userEns = (ens ?? []).filter((e) => e.user_id === uid);
      return !userEns.length || userEns.some((e) => !e.completed_at);
    });
    if (!incomplete.length) { toast({ title: "Everyone's caught up 🎉" }); setBusy(null); return; }
    const rows = incomplete.map((uid) => ({
      user_id: uid, type: "general" as const,
      title: "Keep your learning streak going",
      message: "Your admin sent a reminder to complete your courses.",
      link: "/dashboard",
    }));
    const { error } = await supabase.from("notifications").insert(rows);
    if (error) toast({ title: "Failed to nudge", description: error.message, variant: "destructive" });
    else toast({ title: `Reminded ${rows.length} trainee${rows.length > 1 ? "s" : ""}` });
    setBusy(null);
  };

  const downloadReport = async () => {
    setBusy("pdf");
    try {
      const { data, error } = await supabase.functions.invoke("generate-report", {
        body: { tenant_id: tenantId, type: "progress", format: "pdf" },
      });
      if (error) throw error;
      toast({ title: "Report ready", description: (data as any)?.url ? "Check downloads" : "Saved to reports" });
    } catch (e: any) {
      toast({ title: "Could not generate report", description: e.message, variant: "destructive" });
    } finally { setBusy(null); }
  };

  return (
    <Card>
      <CardHeader><CardTitle>Quick actions</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        <Button asChild variant="outline" className="w-full justify-start">
          <Link to={`${basePath}/cohorts`}><BookPlus className="mr-2 h-4 w-4" /> Assign course to cohort</Link>
        </Button>
        <Button variant="outline" className="w-full justify-start" disabled={busy === "nudge"} onClick={sendReminders}>
          <Bell className="mr-2 h-4 w-4" /> Send reminder to incomplete trainees
        </Button>
        <Button variant="outline" className="w-full justify-start" disabled={busy === "pdf"} onClick={downloadReport}>
          <Download className="mr-2 h-4 w-4" /> Download progress report (PDF)
        </Button>
      </CardContent>
    </Card>
  );
};
