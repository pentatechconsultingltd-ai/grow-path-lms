import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Download, FileText, Share2, Calendar, Loader2, Copy, Trash2 } from "@/components/icons";

type ReportType = "completion" | "compliance" | "engagement";

interface RunResult {
  run_id: string;
  summary: Record<string, unknown>;
  preview_rows: Record<string, unknown>[];
  csv_url?: string;
  pdf_url?: string;
}

interface ReportRun {
  id: string;
  type: ReportType;
  status: string;
  summary: Record<string, unknown>;
  created_at: string;
  pdf_path: string | null;
  csv_path: string | null;
}

interface ReportSchedule {
  id: string;
  type: ReportType;
  frequency: string;
  recipients: string[];
  next_run_at: string;
}

const TYPE_LABELS: Record<ReportType, string> = {
  completion: "Completion",
  compliance: "Compliance",
  engagement: "Engagement",
};

interface ReportGeneratorProps {
  tenantId: string;
}

/**
 * Tenant-scoped report engine UI: generate / preview / download / share / schedule
 * completion, compliance and engagement reports. Drives the generate-report,
 * share-report and schedule-report edge functions. Used by the super-admin
 * Reports console (any tenant) and reusable by per-tenant dashboards.
 */
const ReportGenerator = ({ tenantId }: ReportGeneratorProps) => {
  const { toast } = useToast();
  const [activeType, setActiveType] = useState<ReportType>("completion");
  const [cohorts, setCohorts] = useState<{ id: string; name: string }[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [filters, setFilters] = useState<{ cohort_id?: string; course_id?: string; date_from?: string; date_to?: string; status?: string }>({});
  const [generating, setGenerating] = useState(false);
  const [latest, setLatest] = useState<RunResult | null>(null);
  const [runs, setRuns] = useState<ReportRun[]>([]);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleFreq, setScheduleFreq] = useState<"weekly" | "monthly">("weekly");
  const [scheduleEmails, setScheduleEmails] = useState("");
  const [schedules, setSchedules] = useState<ReportSchedule[]>([]);

  useEffect(() => {
    if (!tenantId) return;
    setLatest(null);
    setFilters({});
    (async () => {
      const [c, co] = await Promise.all([
        supabase.from("cohorts").select("id, name").eq("tenant_id", tenantId).is("archived_at", null),
        supabase.from("courses").select("id, title").eq("tenant_id", tenantId),
      ]);
      setCohorts(c.data || []);
      setCourses(co.data || []);
      loadRuns();
      loadSchedules();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  const loadRuns = async () => {
    if (!tenantId) return;
    const { data } = await supabase
      .from("report_runs")
      .select("id, type, status, summary, created_at, pdf_path, csv_path")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false })
      .limit(10);
    setRuns((data || []) as ReportRun[]);
  };

  const loadSchedules = async () => {
    if (!tenantId) return;
    const { data } = await supabase.functions.invoke("schedule-report", {
      body: { action: "list", tenant_id: tenantId },
    });
    setSchedules(data?.schedules || []);
  };

  const generate = async () => {
    if (!tenantId) return;
    setGenerating(true);
    setLatest(null);
    const payloadFilters: Record<string, unknown> = {};
    if (filters.cohort_id) payloadFilters.cohort_ids = [filters.cohort_id];
    if (filters.course_id) payloadFilters.course_ids = [filters.course_id];
    if (filters.date_from) payloadFilters.date_from = filters.date_from;
    if (filters.date_to) payloadFilters.date_to = filters.date_to;
    if (filters.status) payloadFilters.status = filters.status;

    const { data, error } = await supabase.functions.invoke("generate-report", {
      body: { type: activeType, tenant_id: tenantId, filters: payloadFilters },
    });
    setGenerating(false);
    const res = data as (RunResult & { error?: string }) | null;
    if (error || res?.error) {
      toast({ title: "Failed to generate", description: error?.message || res?.error, variant: "destructive" });
      return;
    }
    setLatest(res);
    toast({ title: "Report ready" });
    loadRuns();
  };

  const share = async (run_id: string) => {
    const { data, error } = await supabase.functions.invoke("share-report", { body: { report_run_id: run_id } });
    const res = data as { token?: string; error?: string } | null;
    if (error || res?.error || !res?.token) {
      toast({ title: "Share failed", variant: "destructive" });
      return;
    }
    const url = `${window.location.origin}/r/${res.token}`;
    setShareUrl(url);
    setShareOpen(true);
  };

  const downloadFromPath = async (path: string) => {
    const { data } = await supabase.storage.from("tenant-assets").createSignedUrl(path, 600);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  const createSchedule = async () => {
    if (!tenantId) return;
    const recipients = scheduleEmails.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
    if (recipients.length === 0 || recipients.length > 5) {
      toast({ title: "Add 1–5 recipient emails", variant: "destructive" });
      return;
    }
    const { error } = await supabase.functions.invoke("schedule-report", {
      body: { action: "create", tenant_id: tenantId, type: activeType, frequency: scheduleFreq, recipients, filters: {} },
    });
    if (error) {
      toast({ title: "Schedule failed", variant: "destructive" });
      return;
    }
    toast({ title: "Schedule created" });
    setScheduleOpen(false);
    setScheduleEmails("");
    loadSchedules();
  };

  const deleteSchedule = async (id: string) => {
    await supabase.functions.invoke("schedule-report", { body: { action: "delete", id } });
    loadSchedules();
  };

  const summaryEntries = useMemo(
    () => latest ? Object.entries(latest.summary).filter(([, v]) => typeof v !== "object") : [],
    [latest]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button variant="outline" onClick={() => setScheduleOpen(true)}>
          <Calendar className="h-4 w-4 mr-2" />
          Schedule delivery
        </Button>
      </div>

      <Tabs value={activeType} onValueChange={(v) => { setActiveType(v as ReportType); setLatest(null); }}>
        <TabsList>
          <TabsTrigger value="completion">Completion</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
        </TabsList>

        {(["completion", "compliance", "engagement"] as ReportType[]).map((t) => (
          <TabsContent key={t} value={t} className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Filters</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs">Cohort</Label>
                  <Select value={filters.cohort_id || "all"} onValueChange={(v) => setFilters((f) => ({ ...f, cohort_id: v === "all" ? undefined : v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All cohorts</SelectItem>
                      {cohorts.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Course</Label>
                  <Select value={filters.course_id || "all"} onValueChange={(v) => setFilters((f) => ({ ...f, course_id: v === "all" ? undefined : v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All courses</SelectItem>
                      {courses.map((c) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {t === "completion" && (
                  <div>
                    <Label className="text-xs">Status</Label>
                    <Select value={filters.status || "all"} onValueChange={(v) => setFilters((f) => ({ ...f, status: v === "all" ? undefined : v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Any</SelectItem>
                        <SelectItem value="Completed">Completed</SelectItem>
                        <SelectItem value="In progress">In progress</SelectItem>
                        <SelectItem value="Not started">Not started</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="flex flex-col justify-end">
                  <Button onClick={generate} disabled={generating} className="w-full">
                    {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                    Generate {TYPE_LABELS[t]} report
                  </Button>
                  <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                    Produces a downloadable PDF and CSV. The file will appear in Recent runs below and can be shared via a 7-day secure link.
                  </p>
                </div>
              </CardContent>
            </Card>

            {latest && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Latest result</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {summaryEntries.map(([k, v]) => (
                      <div key={k} className="rounded-lg border p-3">
                        <p className="text-xs uppercase text-muted-foreground truncate">{k.replace(/_/g, " ")}</p>
                        <p className="text-lg font-semibold">{String(v)}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {latest.pdf_url && (
                      <Button asChild size="sm">
                        <a href={latest.pdf_url} target="_blank" rel="noreferrer">
                          <FileText className="h-4 w-4 mr-2" />PDF
                        </a>
                      </Button>
                    )}
                    {latest.csv_url && (
                      <Button asChild size="sm" variant="outline">
                        <a href={latest.csv_url} target="_blank" rel="noreferrer">
                          <Download className="h-4 w-4 mr-2" />CSV
                        </a>
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => share(latest.run_id)}>
                      <Share2 className="h-4 w-4 mr-2" />Share (7-day link)
                    </Button>
                  </div>

                  {latest.preview_rows.length > 0 && (
                    <div className="border rounded-lg overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            {Object.keys(latest.preview_rows[0]).map((h) => <TableHead key={h}>{h}</TableHead>)}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {latest.preview_rows.slice(0, 25).map((r, i) => (
                            <TableRow key={i}>
                              {Object.keys(latest.preview_rows[0]).map((h) => <TableCell key={h}>{String(r[h] ?? "")}</TableCell>)}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent runs</CardTitle></CardHeader>
        <CardContent>
          {runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reports generated yet for this tenant.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Generated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="capitalize">{r.type}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === "ready" ? "default" : r.status === "failed" ? "destructive" : "secondary"}>
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(r.created_at).toLocaleString()}</TableCell>
                    <TableCell className="text-right space-x-2">
                      {r.pdf_path && <Button size="sm" variant="ghost" onClick={() => downloadFromPath(r.pdf_path!)}><FileText className="h-4 w-4" /></Button>}
                      {r.csv_path && <Button size="sm" variant="ghost" onClick={() => downloadFromPath(r.csv_path!)}><Download className="h-4 w-4" /></Button>}
                      {r.status === "ready" && <Button size="sm" variant="ghost" onClick={() => share(r.id)}><Share2 className="h-4 w-4" /></Button>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {schedules.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Scheduled deliveries</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead>Recipients</TableHead>
                  <TableHead>Next run</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedules.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="capitalize">{s.type}</TableCell>
                    <TableCell className="capitalize">{s.frequency}</TableCell>
                    <TableCell className="text-sm">{(s.recipients || []).join(", ")}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(s.next_run_at).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => deleteSchedule(s.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Public share link</DialogTitle>
            <DialogDescription>Anyone with this link can view the report for 7 days. No login required.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Input value={shareUrl} readOnly />
            <Button onClick={() => { navigator.clipboard.writeText(shareUrl); toast({ title: "Copied" }); }}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule {TYPE_LABELS[activeType]} report</DialogTitle>
            <DialogDescription>Reports are generated automatically and emailed as PDF attachments.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Frequency</Label>
              <Select value={scheduleFreq} onValueChange={(v) => setScheduleFreq(v as "weekly" | "monthly")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Recipient emails (comma or space separated, max 5)</Label>
              <Input value={scheduleEmails} onChange={(e) => setScheduleEmails(e.target.value)} placeholder="alice@co.com, bob@co.com" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setScheduleOpen(false)}>Cancel</Button>
            <Button onClick={createSchedule}>Create schedule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReportGenerator;
