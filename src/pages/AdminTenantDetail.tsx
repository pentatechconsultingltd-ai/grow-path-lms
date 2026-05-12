import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, ExternalLink, Save, Loader2, Trash2, AlertTriangle, KeyRound, Pause, Play, Activity } from "lucide-react";
import { PageLoading } from "@/components/ui/skeletons";
import { TENANT_PLAN_LABEL, TENANT_TYPE_LABEL } from "@/lib/tenant";
import { logTenantActivity } from "@/lib/activityLog";
import type { Tenant } from "@/contexts/TenantContext";

const ROOT_DOMAIN = "cloudproject.click";

const AdminTenantDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({ learners: 0, instructors: 0, courses: 0 });

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("tenants").select("*").eq("id", id).maybeSingle();
    if (data) {
      setTenant(data as unknown as Tenant);
      const [{ count: learners }, { count: courses }] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("tenant_id", id),
        supabase.from("courses").select("id", { count: "exact", head: true }).eq("tenant_id", id),
      ]);
      setStats({ learners: learners || 0, instructors: 0, courses: courses || 0 });
    }
    setLoading(false);
  };

  const update = async (patch: Partial<Tenant>) => {
    if (!tenant) return;
    setSaving(true);
    const { error } = await supabase.from("tenants").update(patch as any).eq("id", tenant.id);
    setSaving(false);
    if (error) {
      toast({ title: "Save failed", description: error.message, variant: "destructive" });
      return;
    }
    setTenant({ ...tenant, ...patch });
    await logTenantActivity(tenant.id, "tenant.updated", {
      targetType: "tenant", targetId: tenant.id, metadata: { fields: Object.keys(patch) },
    });
    toast({ title: "Saved" });
  };

  const remove = async () => {
    if (tenant) {
      await logTenantActivity(tenant.id, "tenant.deleted", {
        targetType: "tenant", targetId: tenant.id, metadata: { name: tenant.name },
      });
    }
    const { error } = await supabase.from("tenants").delete().eq("id", id!);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Tenant deleted" });
    navigate("/admin/tenants");
  };

  const suspend = () => update({ status: tenant?.status === "active" ? "suspended" : "active" });

  if (loading || !tenant) return <div className="flex justify-center py-16"><PageLoading /></div>;

  const seatPct = Math.min(100, Math.round((stats.learners / tenant.seat_limit) * 100));
  const url = tenant.custom_domain || `${tenant.slug}.${ROOT_DOMAIN}`;

  return (
    <div className="space-y-6 max-w-5xl">
      <Button variant="ghost" size="sm" onClick={() => navigate("/admin/tenants")}>
        <ArrowLeft className="h-4 w-4 mr-1" />All tenants
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            {tenant.name}
            <Badge variant={tenant.status === "active" ? "default" : "outline"}>{tenant.status}</Badge>
          </h1>
          <p className="text-sm text-muted-foreground font-mono">{url}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={`https://${url}`} target="_blank" rel="noreferrer">
              Preview site<ExternalLink className="h-3 w-3 ml-1" />
            </a>
          </Button>
        </div>
      </div>

      {seatPct >= 90 && (
        <Card className="border-orange-300 bg-orange-50 dark:bg-orange-950/20">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              Seat limit at {seatPct}% — {stats.learners} of {tenant.seat_limit} seats used.
            </div>
            <Button size="sm">Upgrade plan</Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Learners" value={`${stats.learners} / ${tenant.seat_limit}`} />
        <StatCard label="Instructors" value={`${stats.instructors} / ${tenant.instructor_limit}`} />
        <StatCard label="Active courses" value={String(stats.courses)} />
        <StatCard label={`MRR (${tenant.currency})`} value={Number(tenant.monthly_amount).toLocaleString()} />
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="branding">Branding &amp; domain</TabsTrigger>
          <TabsTrigger value="plan">Plan &amp; billing</TabsTrigger>
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="activity"><Activity className="h-3 w-3 mr-1" />Activity</TabsTrigger>
          <TabsTrigger value="danger">Danger zone</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Tenant details</CardTitle></CardHeader>
            <CardContent className="text-sm">
              <Detail k="Tenant ID" v={tenant.id} mono />
              <Detail k="Type" v={TENANT_TYPE_LABEL[tenant.type]} />
              <Detail k="Plan" v={TENANT_PLAN_LABEL[tenant.plan]} />
              <Detail k="Subdomain" v={`${tenant.slug}.${ROOT_DOMAIN}`} mono />
              <Detail k="Custom domain" v={tenant.custom_domain || "Not configured"} mono />
              <Detail k="Tenant admin" v={tenant.admin_email} />
              <Detail k="Created" v={new Date(tenant.created_at).toLocaleDateString()} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="branding" className="space-y-4 mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Branding</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Organisation name</Label>
                <Input defaultValue={tenant.name} onBlur={(e) => e.target.value !== tenant.name && update({ name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Brand color</Label>
                <div className="flex items-center gap-3">
                  <input type="color" defaultValue={tenant.brand_color}
                    onBlur={(e) => e.target.value !== tenant.brand_color && update({ brand_color: e.target.value })}
                    className="h-10 w-16 rounded border" />
                  <Input defaultValue={tenant.brand_color} className="font-mono w-32"
                    onBlur={(e) => e.target.value !== tenant.brand_color && update({ brand_color: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Logo URL</Label>
                <Input defaultValue={tenant.logo_url ?? ""} placeholder="https://..."
                  onBlur={(e) => (e.target.value || null) !== tenant.logo_url && update({ logo_url: e.target.value || null })} />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>Custom domain</Label>
                <Input defaultValue={tenant.custom_domain ?? ""} placeholder="learn.strathmore.ac.ke"
                  onBlur={(e) => (e.target.value || null) !== tenant.custom_domain && update({ custom_domain: e.target.value || null })} />
                <p className="text-xs text-muted-foreground">
                  Add a CNAME record pointing <code>{tenant.custom_domain || "your.domain"}</code> to <code>{ROOT_DOMAIN}</code>.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="plan" className="space-y-4 mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Plan &amp; billing</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Plan</Label>
                  <select className="w-full rounded-md border h-10 px-3 bg-background"
                    defaultValue={tenant.plan}
                    onChange={(e) => update({ plan: e.target.value as Tenant["plan"] })}>
                    {Object.entries(TENANT_PLAN_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Seat limit</Label>
                  <Input type="number" defaultValue={tenant.seat_limit}
                    onBlur={(e) => Number(e.target.value) !== tenant.seat_limit && update({ seat_limit: Number(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label>Instructor limit</Label>
                  <Input type="number" defaultValue={tenant.instructor_limit}
                    onBlur={(e) => Number(e.target.value) !== tenant.instructor_limit && update({ instructor_limit: Number(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label>Storage limit (GB)</Label>
                  <Input type="number" defaultValue={tenant.storage_limit_gb}
                    onBlur={(e) => Number(e.target.value) !== tenant.storage_limit_gb && update({ storage_limit_gb: Number(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label>Monthly amount ({tenant.currency})</Label>
                  <Input type="number" defaultValue={tenant.monthly_amount}
                    onBlur={(e) => Number(e.target.value) !== tenant.monthly_amount && update({ monthly_amount: Number(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label>Payment method</Label>
                  <Input defaultValue={tenant.next_renewal ?? ""} placeholder="M-Pesa Paybill"
                    onBlur={(e) => update({ payment_method: e.target.value } as any)} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="features" className="space-y-4 mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Feature flags</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {[
                { key: "certificates", label: "Certificates & badges" },
                { key: "analytics", label: "Analytics dashboard" },
                { key: "white_label", label: "White-label branding" },
                { key: "consulting", label: "Consulting module" },
              ].map((f) => (
                <div key={f.key} className="flex items-center justify-between">
                  <p className="text-sm">{f.label}</p>
                  <Switch
                    checked={!!(tenant.feature_flags as any)?.[f.key]}
                    onCheckedChange={(v) =>
                      update({ feature_flags: { ...tenant.feature_flags, [f.key]: v } } as any)
                    }
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4 mt-4">
          <ActivityLog tenantId={tenant.id} />
        </TabsContent>

        <TabsContent value="danger" className="space-y-4 mt-4">
          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className="text-base text-destructive">Danger zone</CardTitle>
              <CardDescription>These actions cannot be undone.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <DangerRow
                label={tenant.status === "active" ? "Suspend tenant" : "Reactivate tenant"}
                desc={tenant.status === "active" ? "Users will lose access until reactivated." : "Restore access for all users."}
                button={
                  <Button variant="outline" size="sm" onClick={suspend}>
                    {tenant.status === "active" ? <><Pause className="h-3 w-3 mr-1" />Suspend</> : <><Play className="h-3 w-3 mr-1" />Reactivate</>}
                  </Button>
                }
              />
              <DangerRow
                label="Force admin password reset"
                desc="Sends a reset link to the tenant admin email."
                button={
                  <Button variant="outline" size="sm" onClick={async () => {
                    await supabase.auth.resetPasswordForEmail(tenant.admin_email, {
                      redirectTo: `${window.location.origin}/reset-password`,
                    });
                    toast({ title: "Reset link sent", description: tenant.admin_email });
                  }}>
                    <KeyRound className="h-3 w-3 mr-1" />Reset admin
                  </Button>
                }
              />
              <DangerRow
                label="Delete tenant"
                desc="Permanently delete this tenant and detach all related data."
                button={
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm"><Trash2 className="h-3 w-3 mr-1" />Delete</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {tenant.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This permanently removes the tenant. Courses and users keep existing but lose their tenant link.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={remove} className="bg-destructive text-destructive-foreground">
                          Delete tenant
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                }
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {saving && (
        <div className="fixed bottom-4 right-4 bg-card border rounded-lg shadow-lg px-3 py-2 text-xs flex items-center gap-2">
          <Loader2 className="h-3 w-3 animate-spin" />Saving…
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value }: { label: string; value: string }) => (
  <Card><CardContent className="p-4">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-lg font-bold">{value}</p>
  </CardContent></Card>
);

const Detail = ({ k, v, mono }: { k: string; v: string; mono?: boolean }) => (
  <div className="flex justify-between py-2 border-b last:border-0">
    <span className="text-muted-foreground">{k}</span>
    <span className={`font-medium ${mono ? "font-mono text-xs" : ""}`}>{v}</span>
  </div>
);

const DangerRow = ({ label, desc, button }: { label: string; desc: string; button: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 py-2 border-b last:border-0">
    <div>
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">{desc}</p>
    </div>
    {button}
  </div>
);

interface ActivityRow {
  id: string;
  action: string;
  actor_id: string | null;
  target_type: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

const ActivityLog = ({ tenantId }: { tenantId: string }) => {
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("tenant_activity_log")
        .select("id, action, actor_id, target_type, metadata, created_at")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(100);
      setRows((data as ActivityRow[]) || []);
      setLoading(false);
    })();
  }, [tenantId]);
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Recent activity</CardTitle></CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <div className="divide-y">
            {rows.map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between text-sm">
                <div>
                  <p className="font-mono text-xs">{r.action}</p>
                  {r.target_type && (
                    <p className="text-xs text-muted-foreground">on {r.target_type}</p>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminTenantDetail;
