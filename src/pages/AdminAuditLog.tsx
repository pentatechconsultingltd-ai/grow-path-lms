import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, ShieldCheck } from "@/components/icons";

type Row = {
  id: string;
  created_at: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  target_label: string | null;
  tenant_id: string | null;
  metadata: Record<string, unknown>;
};

const ACTIONS = [
  "user.created", "user.deleted", "user.role_changed", "user.merged",
  "course.published", "course.unpublished",
  "tenant.created", "tenant.suspended", "tenant.unsuspended",
  "plan.changed", "payment.recorded",
  "instructor_application.approved", "instructor_application.rejected",
  "announcement.sent",
];

const PageInner = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [actor, setActor] = useState("");
  const [action, setAction] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      let q = supabase.from("audit_log" as never).select("*").order("created_at", { ascending: false }).limit(1000);
      const { data } = await (q as never);
      setRows(((data as Row[]) || []));
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (action !== "all" && r.action !== action) return false;
      if (actor && !`${r.actor_email ?? ""} ${r.actor_role ?? ""}`.toLowerCase().includes(actor.toLowerCase())) return false;
      if (from && new Date(r.created_at) < new Date(from)) return false;
      if (to && new Date(r.created_at) > new Date(to + "T23:59:59")) return false;
      return true;
    });
  }, [rows, actor, action, from, to]);

  const exportCsv = () => {
    const header = ["Timestamp", "Actor Email", "Actor Role", "Action", "Target Type", "Target", "Tenant ID", "Details"];
    const lines = [header.join(",")].concat(
      filtered.map((r) =>
        [
          new Date(r.created_at).toISOString(),
          r.actor_email ?? "",
          r.actor_role ?? "",
          r.action,
          r.target_type ?? "",
          r.target_label ?? r.target_id ?? "",
          r.tenant_id ?? "",
          JSON.stringify(r.metadata ?? {}),
        ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
      )
    );
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><ShieldCheck className="h-6 w-6" /> Audit Log</h1>
          <p className="text-sm text-muted-foreground">Read-only record of administrative activity across the platform.</p>
        </div>
        <Button onClick={exportCsv} variant="outline" className="gap-2">
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Filters</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div>
            <label className="text-xs text-muted-foreground">From</label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">To</label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Actor (email or role)</label>
            <Input value={actor} onChange={(e) => setActor(e.target.value)} placeholder="e.g. admin@…" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Action</label>
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All actions</SelectItem>
                {ACTIONS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No audit entries match your filters.</td></tr>
              ) : filtered.map((r) => (
                <tr key={r.id} className="border-t border-border align-top">
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{new Date(r.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.actor_email ?? "system"}</div>
                    {r.actor_role && <div className="text-xs text-muted-foreground">{r.actor_role}</div>}
                  </td>
                  <td className="px-4 py-3"><Badge variant="outline">{r.action}</Badge></td>
                  <td className="px-4 py-3">
                    {r.target_label || r.target_type ? (
                      <>
                        <div>{r.target_label ?? r.target_id ?? "—"}</div>
                        {r.target_type && <div className="text-xs text-muted-foreground">{r.target_type}</div>}
                      </>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 max-w-md">
                    <pre className="text-xs whitespace-pre-wrap break-words text-muted-foreground">{Object.keys(r.metadata || {}).length ? JSON.stringify(r.metadata, null, 0) : "—"}</pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};

const AdminAuditLog = () => (
  <DashboardLayout role="admin">
    <PageInner />
  </DashboardLayout>
);

export default AdminAuditLog;
