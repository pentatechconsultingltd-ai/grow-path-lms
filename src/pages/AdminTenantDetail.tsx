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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, ExternalLink, Loader2, Trash2, AlertTriangle, KeyRound, Pause, Play, Activity, Copy, RefreshCw, ShieldCheck, UserPlus } from "@/components/icons";
import { PageLoading } from "@/components/ui/skeletons";
import { TENANT_PLAN_LABEL, TENANT_TYPE_LABEL } from "@/lib/tenant";
import { logTenantActivity } from "@/lib/activityLog";
import { logAudit } from "@/lib/auditLog";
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
  const [regenerating, setRegenerating] = useState(false);
  const [credentialDialog, setCredentialDialog] = useState<null | {
    email: string; password: string; loginUrl: string; created: boolean;
  }>(null);
  const [activityVersion, setActivityVersion] = useState(0);
  const [adminProvisioned, setAdminProvisioned] = useState<boolean>(true);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("tenants").select("*").eq("id", id).maybeSingle();
    if (data) {
      setTenant(data as unknown as Tenant);
      const [{ count: learners }, { count: courses }, { count: admins }] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("tenant_id", id),
        supabase.from("courses").select("id", { count: "exact", head: true }).eq("tenant_id", id),
        supabase.from("tenant_admins").select("id", { count: "exact", head: true }).eq("tenant_id", id),
      ]);
      setStats({ learners: learners || 0, instructors: 0, courses: courses || 0 });
      setAdminProvisioned((admins || 0) > 0);
    }
    setLoading(false);
  };

  const retryProvisioning = async () => {
    if (!tenant) return;
    setRetrying(true);
    const { data, error } = await supabase.functions.invoke("create-tenant-admin", {
      body: {
        tenant_id: tenant.id,
        email: tenant.admin_email,
        full_name: tenant.name,
        mode: "generated",
        rollback_on_failure: false,
      },
    });
    setRetrying(false);
    if (error || (data as any)?.error) {
      toast({
        title: "Retry failed",
        description: (data as any)?.error || error?.message,
        variant: "destructive",
      });
      return;
    }
    setCredentialDialog({
      email: (data as any).email,
      password: (data as any).password,
      loginUrl: (data as any).login_url,
      created: (data as any).created,
    });
    setActivityVersion((v) => v + 1);
    load();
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

  const suspend = async () => {
    const next = tenant?.status === "active" ? "suspended" : "active";
    await update({ status: next });
    if (tenant) {
      logAudit(next === "suspended" ? "tenant.suspended" : "tenant.unsuspended", {
        targetType: "tenant", targetId: tenant.id, targetLabel: tenant.name, tenantId: tenant.id,
      });
    }
  };

  const copyText = (val: string, label = "Copied") => {
    navigator.clipboard.writeText(val);
    toast({ title: label });
  };

  const regeneratePassword = async () => {
    if (!tenant) return;
    setRegenerating(true);
    const { data, error } = await supabase.functions.invoke("create-tenant-admin", {
      body: {
        tenant_id: tenant.id,
        email: tenant.admin_email,
        full_name: tenant.name,
        mode: "generated",
      },
    });
    setRegenerating(false);
    if (error || (data as any)?.error) {
      toast({
        title: "Could not regenerate password",
        description: (data as any)?.error || error?.message,
        variant: "destructive",
      });
      return;
    }
    setCredentialDialog({
      email: (data as any).email,
      password: (data as any).password,
      loginUrl: (data as any).login_url,
      created: (data as any).created,
    });
    setActivityVersion((v) => v + 1);
  };

  const sendResetEmail = async () => {
    if (!tenant) return;
    const { error } = await supabase.auth.resetPasswordForEmail(tenant.admin_email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast({ title: "Could not send", description: error.message, variant: "destructive" });
      return;
    }
    await logTenantActivity(tenant.id, "tenant_admin.reset_email_sent", {
      targetType: "user", metadata: { email: tenant.admin_email },
    });
    toast({ title: "Reset link sent", description: tenant.admin_email });
    setActivityVersion((v) => v + 1);
  };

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

      {!adminProvisioned && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <span>
                Admin user was not provisioned for <span className="font-mono">{tenant.admin_email}</span>.
              </span>
            </div>
            <Button size="sm" onClick={retryProvisioning} disabled={retrying}>
              {retrying ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <RefreshCw className="h-3 w-3 mr-1" />}
              Retry provisioning
            </Button>
          </CardContent>
        </Card>
      )}

      {seatPct >= 90 && (
        <Card className="border-orange-300 bg-orange-50 dark:bg-orange-950/20">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              Seat limit at {seatPct}%, {stats.learners} of {tenant.seat_limit} seats used.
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
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="branding">Branding &amp; domain</TabsTrigger>
          <TabsTrigger value="plan">Plan &amp; billing</TabsTrigger>
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="access"><ShieldCheck className="h-3 w-3 mr-1" />Admin access</TabsTrigger>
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

        <TabsContent value="access" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tenant admin access</CardTitle>
              <CardDescription>
                Manage credentials for <span className="font-mono">{tenant.admin_email}</span>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border p-4 flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-md">
                  <p className="text-sm font-medium flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />Regenerate password
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Generates a new strong password for this admin (same email). The current password
                    stops working immediately. You'll see the new password once, copy it before closing.
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" disabled={regenerating}>
                      {regenerating ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                      Regenerate password
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Regenerate admin password?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will immediately replace the password for <strong>{tenant.admin_email}</strong>.
                        Their existing sessions will continue to work, but they will need the new password to sign in again.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={regeneratePassword}>Regenerate</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

              <div className="rounded-lg border p-4 flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-md">
                  <p className="text-sm font-medium flex items-center gap-2">
                    <KeyRound className="h-4 w-4" />Send password reset email
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Lets the admin choose their own new password via the standard "forgot password" link.
                    Use this if you'd rather not handle the password yourself.
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={sendResetEmail}>
                  <KeyRound className="h-3 w-3 mr-1" />Send reset link
                </Button>
              </div>

              <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                Login URL: <span className="font-mono text-foreground">https://{tenant.slug}.{ROOT_DOMAIN}/login</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4 mt-4">
          <ActivityLog tenantId={tenant.id} version={activityVersion} />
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
        <div className="fixed bottom-4 right-4 bg-card border rounded-lg px-3 py-2 text-xs flex items-center gap-2">
          <Loader2 className="h-3 w-3 animate-spin" />Saving…
        </div>
      )}

      {/* One-time credential reveal dialog */}
      <Dialog open={!!credentialDialog} onOpenChange={(o) => { if (!o) setCredentialDialog(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New password generated</DialogTitle>
            <DialogDescription>
              Copy these credentials now, the password won't be shown again. Share them securely with the tenant admin.
            </DialogDescription>
          </DialogHeader>
          {credentialDialog && (
            <div className="space-y-3">
              <CredRow label="Login URL" value={credentialDialog.loginUrl} onCopy={() => copyText(credentialDialog.loginUrl, "URL copied")} />
              <CredRow label="Email" value={credentialDialog.email} onCopy={() => copyText(credentialDialog.email, "Email copied")} />
              <CredRow label="New password" value={credentialDialog.password} mono onCopy={() => copyText(credentialDialog.password, "Password copied")} />
              <Button
                variant="outline"
                className="w-full"
                onClick={() => copyText(
                  `Login: ${credentialDialog.loginUrl}\nEmail: ${credentialDialog.email}\nPassword: ${credentialDialog.password}`,
                  "All credentials copied"
                )}
              >
                <Copy className="h-4 w-4 mr-1" />Copy all
              </Button>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setCredentialDialog(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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

const CredRow = ({ label, value, mono, onCopy }: { label: string; value: string; mono?: boolean; onCopy: () => void }) => (
  <div>
    <Label className="text-xs">{label}</Label>
    <div className="flex items-center gap-2 mt-1">
      <Input readOnly value={value} className={mono ? "font-mono" : ""} />
      <Button type="button" variant="outline" size="icon" onClick={onCopy}>
        <Copy className="h-4 w-4" />
      </Button>
    </div>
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

const ACTION_LABEL: Record<string, { label: string; icon: any; tone: string }> = {
  "tenant.created": { label: "Tenant created", icon: UserPlus, tone: "text-emerald-600" },
  "tenant.updated": { label: "Tenant settings updated", icon: Activity, tone: "text-muted-foreground" },
  "tenant.deleted": { label: "Tenant deleted", icon: Trash2, tone: "text-destructive" },
  "tenant_admin.created": { label: "Tenant admin created", icon: UserPlus, tone: "text-emerald-600" },
  "tenant_admin.password_reset": { label: "Admin password regenerated", icon: RefreshCw, tone: "text-orange-600" },
  "tenant_admin.reset_email_sent": { label: "Password reset email sent", icon: KeyRound, tone: "text-blue-600" },
};

const ActivityLog = ({ tenantId, version }: { tenantId: string; version: number }) => {
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [actors, setActors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "credentials">("all");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("tenant_activity_log")
        .select("id, action, actor_id, target_type, metadata, created_at")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(200);
      const list = (data as ActivityRow[]) || [];
      setRows(list);

      const ids = Array.from(new Set(list.map((r) => r.actor_id).filter(Boolean))) as string[];
      if (ids.length) {
        const { data: profs } = await supabase
          .from("profiles").select("user_id, full_name").in("user_id", ids);
        const map: Record<string, string> = {};
        (profs || []).forEach((p: any) => { map[p.user_id] = p.full_name || " "; });
        setActors(map);
      } else {
        setActors({});
      }
      setLoading(false);
    })();
  }, [tenantId, version]);

  const filtered = filter === "credentials"
    ? rows.filter((r) => r.action.startsWith("tenant_admin."))
    : rows;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base">Activity log</CardTitle>
          <CardDescription>Audit trail of admin actions including credential changes.</CardDescription>
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>All</Button>
          <Button size="sm" variant={filter === "credentials" ? "default" : "outline"} onClick={() => setFilter("credentials")}>
            Credentials
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <div className="divide-y">
            {filtered.map((r) => {
              const meta = ACTION_LABEL[r.action] ?? { label: r.action, icon: Activity, tone: "text-muted-foreground" };
              const Icon = meta.icon;
              const actor = r.actor_id ? actors[r.actor_id] || "Unknown user" : "System";
              const targetEmail = (r.metadata as any)?.email;
              return (
                <div key={r.id} className="py-3 flex items-start justify-between gap-3 text-sm">
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${meta.tone}`} />
                    <div className="min-w-0">
                      <p className="font-medium truncate">{meta.label}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        by <span className="text-foreground">{actor}</span>
                        {targetEmail && <> · target <span className="font-mono">{targetEmail}</span></>}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(r.created_at).toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminTenantDetail;
