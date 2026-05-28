import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { logTenantActivity } from "@/lib/activityLog";
import { logAudit } from "@/lib/auditLog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ArrowLeft, ArrowRight, Building2, Briefcase, HeartHandshake, User, Check, Loader2, Copy, RefreshCw, Eye, EyeOff } from "@/components/icons";
import { RESERVED_SUBDOMAINS, SLUG_REGEX, TENANT_TYPE_LABEL } from "@/lib/tenant";
import { OrgTypeConfigPanel, makeDefaultConfig } from "@/components/onboarding/OrgTypeConfigPanel";

type TenantType = "institution" | "corporate" | "ngo" | "individual";
type Plan = "freemium" | "growth" | "enterprise" | "custom";
type PwMode = "generated" | "manual";

const ROOT_DOMAIN = "cloudproject.click";

const TYPE_OPTIONS: { value: TenantType; title: string; desc: string; icon: any }[] = [
  { value: "institution", title: "Institution", desc: "University, TVET, college", icon: Building2 },
  { value: "corporate", title: "Corporate", desc: "Employee training, seats", icon: Briefcase },
  { value: "ngo", title: "NGO / Org", desc: "Community, women-focused, rural", icon: HeartHandshake },
  { value: "individual", title: "Individual", desc: "Subscription learner portal", icon: User },
];

const PLAN_OPTIONS: { value: Plan; price: string; seats: string; desc?: string }[] = [
  { value: "freemium", price: "KES 0", seats: "Up to 50 learners" },
  { value: "growth", price: "KES 8,500/mo", seats: "Up to 500 learners" },
  { value: "enterprise", price: "Custom", seats: "Unlimited learners", desc: "Recommended" },
  { value: "custom", price: "Custom", seats: "Custom seats" },
];

const STEPS = ["Org type", "Identity & access", "Subdomain", "Plan & features", "Review"];

function generatePassword(length = 14) {
  const upper = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*?";
  const all = upper + lower + digits + symbols;
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  let out = pick(upper) + pick(lower) + pick(digits) + pick(symbols);
  for (let i = out.length; i < length; i++) out += pick(all);
  return out.split("").sort(() => Math.random() - 0.5).join("");
}

const AdminTenantNew = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [type, setType] = useState<TenantType>("institution");
  const [orgConfig, setOrgConfig] = useState<any>(makeDefaultConfig("institution"));
  const [name, setName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminName, setAdminName] = useState("");
  const [pwMode, setPwMode] = useState<PwMode>("generated");
  const [generatedPw, setGeneratedPw] = useState<string>(generatePassword());
  const [manualPw, setManualPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [brandColor, setBrandColor] = useState("#534AB7");
  const [slug, setSlug] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [plan, setPlan] = useState<Plan>("enterprise");
  const [flags, setFlags] = useState({
    certificates: true, analytics: true, white_label: true, consulting: false,
  });

  const [resultDialog, setResultDialog] = useState<null | {
    tenantId: string; email: string; password: string; loginUrl: string; created: boolean;
  }>(null);

  const slugError = (() => {
    if (!slug) return null;
    if (RESERVED_SUBDOMAINS.has(slug.toLowerCase())) return "This subdomain is reserved";
    if (!SLUG_REGEX.test(slug.toLowerCase())) return "Use lowercase letters, numbers, and hyphens (3–32 chars)";
    return null;
  })();

  const passwordValid = pwMode === "generated" ? generatedPw.length >= 8 : manualPw.length >= 8;

  const canNext = (() => {
    if (step === 0) return !!type;
    if (step === 1) return name.trim().length > 1 && /\S+@\S+\.\S+/.test(adminEmail) && passwordValid;
    if (step === 2) return slug && !slugError;
    if (step === 3) return !!plan;
    return true;
  })();

  const copy = (val: string, label = "Copied") => {
    navigator.clipboard.writeText(val);
    toast({ title: label });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const seatMap = { freemium: 50, growth: 500, enterprise: 10000, custom: 100 };
    const priceMap = { freemium: 0, growth: 8500, enterprise: 48000, custom: 0 };
    const { data, error } = await supabase
      .from("tenants")
      .insert({
        name,
        slug: slug.toLowerCase(),
        type,
        admin_email: adminEmail,
        brand_color: brandColor,
        custom_domain: customDomain || null,
        plan,
        seat_limit: seatMap[plan],
        monthly_amount: priceMap[plan],
        feature_flags: flags,
        created_by: user?.id,
      })
      .select()
      .single();

    if (error || !data) {
      setSubmitting(false);
      toast({ title: "Could not create tenant", description: error?.message, variant: "destructive" });
      return;
    }

    await logTenantActivity(data.id, "tenant.created", {
      targetType: "tenant", targetId: data.id, metadata: { name, plan, slug },
    });
    logAudit("tenant.created", { targetType: "tenant", targetId: data.id, targetLabel: name, tenantId: data.id, metadata: { plan, slug, type } });

    // Persist org-type-specific onboarding config
    await supabase.from("tenant_onboarding_config").insert({
      tenant_id: data.id, org_type: type, config: orgConfig,
    });
    if (type === "ngo" && orgConfig?.beneficiary_label) {
      await supabase.from("tenants").update({ beneficiary_label: orgConfig.beneficiary_label }).eq("id", data.id);
    }
    const depts = (orgConfig?.departments ?? []) as { name: string; head?: string }[];
    if (depts.length) {
      await supabase.from("tenant_departments").insert(
        depts.filter((d) => d.name).map((d) => ({ tenant_id: data.id, name: d.name }))
      );
    }

    // Provision tenant admin
    const password = pwMode === "generated" ? generatedPw : manualPw;
    const { data: provRes, error: provErr } = await supabase.functions.invoke("create-tenant-admin", {
      body: {
        tenant_id: data.id,
        email: adminEmail,
        full_name: adminName || name,
        password,
        mode: pwMode,
        rollback_on_failure: true,
      },
    });

    setSubmitting(false);

    if (provErr || (provRes as any)?.error) {
      toast({
        title: "Provisioning failed, tenant rolled back",
        description:
          (provRes as any)?.error ||
          provErr?.message ||
          "The tenant record was removed. Please try again.",
        variant: "destructive",
      });
      navigate(`/admin/tenants`);
      return;
    }

    setResultDialog({
      tenantId: data.id,
      email: (provRes as any).email,
      password: (provRes as any).password,
      loginUrl: (provRes as any).login_url,
      created: (provRes as any).created,
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate("/admin/tenants")}>
        <ArrowLeft className="h-4 w-4 mr-1" />Back to tenants
      </Button>

      {/* Stepper */}
      <div className="flex items-center justify-between text-xs">
        {STEPS.map((label, i) => (
          <div key={label} className="flex-1 flex items-center">
            <div className={`flex items-center gap-2 ${i === step ? "text-primary font-medium" : i < step ? "text-foreground" : "text-muted-foreground"}`}>
              <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] ${i === step ? "bg-primary text-primary-foreground" : i < step ? "bg-primary/20 text-primary" : "bg-muted"}`}>
                {i < step ? <Check className="h-3 w-3" /> : i + 1}
              </div>
              <span className="hidden sm:inline">{label}</span>
            </div>
            {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border mx-2" />}
          </div>
        ))}
      </div>

      <Card>
        <CardContent className="p-6">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold">What type of organisation is this tenant?</h2>
                <p className="text-sm text-muted-foreground">This determines the default flow and recommended plan.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {TYPE_OPTIONS.map((opt) => {
                  const active = type === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => { setType(opt.value); setOrgConfig(makeDefaultConfig(opt.value)); }}
                      className={`text-left p-4 rounded-lg border-2 transition-colors ${active ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/30"}`}
                    >
                      <opt.icon className={`h-5 w-5 mb-2 ${active ? "text-primary" : "text-muted-foreground"}`} />
                      <p className="font-semibold">{opt.title}</p>
                      <p className="text-xs text-muted-foreground">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
              <OrgTypeConfigPanel type={type} value={orgConfig} onChange={setOrgConfig} />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold">Identity &amp; tenant admin</h2>
                <p className="text-sm text-muted-foreground">Set up the org details and provision the tenant admin login in one step.</p>
              </div>
              <div className="space-y-2">
                <Label>Organisation name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Strathmore University" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Tenant admin name</Label>
                  <Input value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Jane Doe" />
                </div>
                <div className="space-y-2">
                  <Label>Tenant admin email</Label>
                  <Input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="admin@strathmore.ac.ke" />
                </div>
              </div>

              <div className="rounded-lg border p-4 space-y-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Admin password</p>
                    <p className="text-xs text-muted-foreground">Choose how you'd like to set the first password.</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPwMode("generated")}
                    className={`text-left p-3 rounded-md border-2 transition-colors ${pwMode === "generated" ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/30"}`}
                  >
                    <p className="text-sm font-medium">Generate strong password</p>
                    <p className="text-xs text-muted-foreground">Recommended, 14 chars, mixed</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPwMode("manual")}
                    className={`text-left p-3 rounded-md border-2 transition-colors ${pwMode === "manual" ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/30"}`}
                  >
                    <p className="text-sm font-medium">Set manually</p>
                    <p className="text-xs text-muted-foreground">At least 8 characters</p>
                  </button>
                </div>

                {pwMode === "generated" ? (
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={showPw ? generatedPw : "•".repeat(generatedPw.length)}
                      className="font-mono"
                    />
                    <Button type="button" variant="outline" size="icon" onClick={() => setShowPw((s) => !s)} title={showPw ? "Hide" : "Show"}>
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button type="button" variant="outline" size="icon" onClick={() => setGeneratedPw(generatePassword())} title="Regenerate">
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" onClick={() => copy(generatedPw, "Password copied")} title="Copy">
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Input
                      type={showPw ? "text" : "password"}
                      value={manualPw}
                      onChange={(e) => setManualPw(e.target.value)}
                      placeholder="At least 8 characters"
                      className="font-mono"
                    />
                    <Button type="button" variant="outline" size="icon" onClick={() => setShowPw((s) => !s)}>
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                )}
                {!passwordValid && (
                  <p className="text-xs text-destructive">Password must be at least 8 characters.</p>
                )}
                <p className="text-xs text-muted-foreground">
                  You'll see the final credentials on the next screen, copy them safely. The admin can change their password after first login.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Brand color</Label>
                <div className="flex items-center gap-3">
                  <input type="color" value={brandColor} onChange={(e) => setBrandColor(e.target.value)} className="h-10 w-16 rounded border border-input" />
                  <Input value={brandColor} onChange={(e) => setBrandColor(e.target.value)} className="font-mono w-32" />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold">Subdomain &amp; white-label</h2>
                <p className="text-sm text-muted-foreground">Each tenant gets their own branded URL.</p>
              </div>
              <div className="space-y-2">
                <Label>Subdomain</Label>
                <div className="flex items-center gap-2">
                  <Input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="strathmore" className="font-mono" />
                  <span className="text-sm text-muted-foreground font-mono">.{ROOT_DOMAIN}</span>
                </div>
                {slug && !slugError && (
                  <p className="text-xs text-muted-foreground">Preview: <span className="font-mono text-foreground">{slug}.{ROOT_DOMAIN}</span></p>
                )}
                {slugError && <p className="text-xs text-destructive">{slugError}</p>}
              </div>
              <div className="space-y-2">
                <Label>Custom domain (optional)</Label>
                <Input value={customDomain} onChange={(e) => setCustomDomain(e.target.value)} placeholder="learn.strathmore.ac.ke" />
                <p className="text-xs text-muted-foreground">Requires a CNAME record pointing to our platform.</p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                <p className="font-semibold mb-1">How routing works</p>
                <p className="text-muted-foreground font-mono">
                  {slug || "yourtenant"}.{ROOT_DOMAIN} → routing middleware → tenant config → branded UI served
                </p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold">Plan &amp; features</h2>
                <p className="text-sm text-muted-foreground">Choose the billing plan and toggle individual features.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PLAN_OPTIONS.map((p) => {
                  const active = plan === p.value;
                  return (
                    <button
                      key={p.value}
                      onClick={() => setPlan(p.value)}
                      className={`text-left p-4 rounded-lg border-2 relative transition-colors ${active ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/30"}`}
                    >
                      {p.desc && <Badge className="absolute -top-2 right-2">{p.desc}</Badge>}
                      <p className="font-semibold capitalize">{p.value}</p>
                      <p className="text-lg font-bold">{p.price}</p>
                      <p className="text-xs text-muted-foreground">{p.seats}</p>
                    </button>
                  );
                })}
              </div>
              <div className="space-y-3">
                <p className="text-sm font-semibold">Feature flags</p>
                {[
                  { key: "certificates" as const, label: "Certificates & badges", desc: "Issue verified completion certificates" },
                  { key: "analytics" as const, label: "Analytics dashboard", desc: "Learner progress and engagement metrics" },
                  { key: "white_label" as const, label: "White-label branding", desc: "Remove platform logo from tenant UI" },
                  { key: "consulting" as const, label: "Consulting module", desc: "Enable consultant role and project workflows" },
                ].map((f) => (
                  <div key={f.key} className="flex items-center justify-between p-3 rounded-lg border">
                    <div>
                      <p className="text-sm font-medium">{f.label}</p>
                      <p className="text-xs text-muted-foreground">{f.desc}</p>
                    </div>
                    <Switch checked={flags[f.key]} onCheckedChange={(v) => setFlags((s) => ({ ...s, [f.key]: v }))} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold">Review &amp; launch</h2>
                <p className="text-sm text-muted-foreground">Confirm everything looks right before creating this tenant.</p>
              </div>
              <ReviewSection title="Identity" items={[
                ["Org name", name],
                ["Admin name", adminName || " "],
                ["Admin email", adminEmail],
                ["Password mode", pwMode === "generated" ? "Auto-generated" : "Manually set"],
                ["Org type", TENANT_TYPE_LABEL[type]],
                ["Brand color", brandColor],
              ]} />
              <ReviewSection title="Subdomain" items={[
                ["Primary URL", `${slug}.${ROOT_DOMAIN}`],
                ...(customDomain ? [["Custom domain", customDomain] as [string, string]] : []),
              ]} />
              <ReviewSection title="Plan & features" items={[
                ["Plan", plan],
                ...Object.entries(flags).map(([k, v]) => [k.replace("_", " "), v ? "On" : "Off"] as [string, string]),
              ]} />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>
          <ArrowLeft className="h-4 w-4 mr-1" />Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button disabled={!canNext} onClick={() => setStep(step + 1)}>
            Next<ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Check className="h-4 w-4 mr-1" />}
            Create tenant &amp; admin
          </Button>
        )}
      </div>

      {/* One-time credentials reveal */}
      <Dialog open={!!resultDialog} onOpenChange={(o) => { if (!o && resultDialog) navigate(`/admin/tenants/${resultDialog.tenantId}`); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Tenant admin {resultDialog?.created ? "created" : "updated"}</DialogTitle>
            <DialogDescription>
              Copy these credentials now, the password won't be shown again. Share them securely with the tenant admin.
            </DialogDescription>
          </DialogHeader>
          {resultDialog && (
            <div className="space-y-3">
              <CredRow label="Login URL" value={resultDialog.loginUrl} onCopy={() => copy(resultDialog.loginUrl, "URL copied")} />
              <CredRow label="Email" value={resultDialog.email} onCopy={() => copy(resultDialog.email, "Email copied")} />
              <CredRow label="Password" value={resultDialog.password} mono onCopy={() => copy(resultDialog.password, "Password copied")} />
              <Button
                variant="outline"
                className="w-full"
                onClick={() => copy(
                  `Login: ${resultDialog.loginUrl}\nEmail: ${resultDialog.email}\nPassword: ${resultDialog.password}`,
                  "All credentials copied"
                )}
              >
                <Copy className="h-4 w-4 mr-1" />Copy all
              </Button>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => resultDialog && navigate(`/admin/tenants/${resultDialog.tenantId}`)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const ReviewSection = ({ title, items }: { title: string; items: [string, string][] }) => (
  <div>
    <p className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-2">{title}</p>
    <div className="rounded-lg border divide-y">
      {items.map(([k, v]) => (
        <div key={k} className="flex justify-between p-3 text-sm">
          <span className="text-muted-foreground capitalize">{k}</span>
          <span className="font-medium">{v}</span>
        </div>
      ))}
    </div>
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

export default AdminTenantNew;
