import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Settings, Globe, CreditCard, ToggleRight, Save, Loader2, Mail } from "lucide-react";

interface SettingsMap {
  platform_name: string;
  default_currency: string;
  payment_methods: string[];
  enable_free_courses: boolean;
  enable_institution_access: boolean;
  invitation_expiry_hours: number;
  invitation_resend_enabled: boolean;
}

const defaultSettings: SettingsMap = {
  platform_name: "GrowPath LMS",
  default_currency: "KES",
  payment_methods: ["mpesa", "card"],
  enable_free_courses: true,
  enable_institution_access: true,
  invitation_expiry_hours: 48,
  invitation_resend_enabled: true,
};

const AdminSettings = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<SettingsMap>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const { data } = await supabase.from("platform_settings").select("key, value");
    if (data) {
      const map: any = { ...defaultSettings };
      data.forEach((row: any) => {
        const val = row.value;
        if (row.key === "platform_name") map.platform_name = typeof val === "string" ? val : String(val);
        else if (row.key === "default_currency") map.default_currency = typeof val === "string" ? val : String(val);
        else if (row.key === "payment_methods") map.payment_methods = Array.isArray(val) ? val : ["mpesa", "card"];
        else if (row.key === "enable_free_courses") map.enable_free_courses = val === true || val === "true";
        else if (row.key === "enable_institution_access") map.enable_institution_access = val === true || val === "true";
        else if (row.key === "invitation_expiry_hours") {
          const n = typeof val === "number" ? val : Number(val);
          map.invitation_expiry_hours = Number.isFinite(n) && n > 0 ? n : 48;
        }
        else if (row.key === "invitation_resend_enabled") map.invitation_resend_enabled = val === true || val === "true";
      });
      setSettings(map);
    }
    setLoading(false);
  };

  const saveSettings = async () => {
    setSaving(true);
    const updates = [
      { key: "platform_name", value: JSON.stringify(settings.platform_name) },
      { key: "default_currency", value: JSON.stringify(settings.default_currency) },
      { key: "payment_methods", value: JSON.stringify(settings.payment_methods) },
      { key: "enable_free_courses", value: JSON.stringify(settings.enable_free_courses) },
      { key: "enable_institution_access", value: JSON.stringify(settings.enable_institution_access) },
      { key: "invitation_expiry_hours", value: JSON.stringify(Number(settings.invitation_expiry_hours) || 48) },
      { key: "invitation_resend_enabled", value: JSON.stringify(settings.invitation_resend_enabled) },
    ];

    for (const u of updates) {
      // Upsert so newly-introduced keys get created
      await supabase.from("platform_settings").upsert({ key: u.key, value: JSON.parse(u.value) }, { onConflict: "key" });
    }

    setSaving(false);
    toast({ title: "Settings saved successfully" });
  };

  const togglePaymentMethod = (method: string) => {
    setSettings(prev => ({
      ...prev,
      payment_methods: prev.payment_methods.includes(method)
        ? prev.payment_methods.filter(m => m !== method)
        : [...prev.payment_methods, method],
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Platform Settings</h1>
          <p className="text-sm text-muted-foreground">Configure your LMS platform</p>
        </div>
        <Button onClick={saveSettings} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
          Save Changes
        </Button>
      </div>

      {/* General */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="h-4 w-4" /> General
          </CardTitle>
          <CardDescription>Basic platform configuration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Platform Name</Label>
            <Input
              value={settings.platform_name}
              onChange={e => setSettings(prev => ({ ...prev, platform_name: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label>Default Currency</Label>
            <Select
              value={settings.default_currency}
              onValueChange={v => setSettings(prev => ({ ...prev, default_currency: v }))}
            >
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="KES">KES (Kenyan Shilling)</SelectItem>
                <SelectItem value="USD">USD (US Dollar)</SelectItem>
                <SelectItem value="EUR">EUR (Euro)</SelectItem>
                <SelectItem value="GBP">GBP (British Pound)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Payment */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="h-4 w-4" /> Payment Methods
          </CardTitle>
          <CardDescription>Enable or disable payment methods</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">M-Pesa</p>
              <p className="text-xs text-muted-foreground">Accept mobile money payments</p>
            </div>
            <Switch
              checked={settings.payment_methods.includes("mpesa")}
              onCheckedChange={() => togglePaymentMethod("mpesa")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Card Payments</p>
              <p className="text-xs text-muted-foreground">Accept Visa, Mastercard, etc.</p>
            </div>
            <Switch
              checked={settings.payment_methods.includes("card")}
              onCheckedChange={() => togglePaymentMethod("card")}
            />
          </div>
        </CardContent>
      </Card>

      {/* Feature Toggles */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ToggleRight className="h-4 w-4" /> Feature Toggles
          </CardTitle>
          <CardDescription>Enable or disable platform features</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Free Courses</p>
              <p className="text-xs text-muted-foreground">Allow courses with zero price to be published</p>
            </div>
            <Switch
              checked={settings.enable_free_courses}
              onCheckedChange={v => setSettings(prev => ({ ...prev, enable_free_courses: v }))}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Institution Access</p>
              <p className="text-xs text-muted-foreground">Allow institution-based course access for members</p>
            </div>
            <Switch
              checked={settings.enable_institution_access}
              onCheckedChange={v => setSettings(prev => ({ ...prev, enable_institution_access: v }))}
            />
          </div>
        </CardContent>
      </Card>

      {/* Invitations */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Mail className="h-4 w-4" /> Student Invitations
          </CardTitle>
          <CardDescription>Configure how invitation emails behave</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Expiry duration (hours)</Label>
            <Input
              type="number" min={1} max={720}
              className="w-32"
              value={settings.invitation_expiry_hours}
              onChange={e => setSettings(prev => ({ ...prev, invitation_expiry_hours: Number(e.target.value) }))}
            />
            <p className="text-xs text-muted-foreground">How long invitation links remain valid (default: 48 hours).</p>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Allow resending invitations</p>
              <p className="text-xs text-muted-foreground">Lets admins regenerate the link & extend expiry</p>
            </div>
            <Switch
              checked={settings.invitation_resend_enabled}
              onCheckedChange={v => setSettings(prev => ({ ...prev, invitation_resend_enabled: v }))}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSettings;
