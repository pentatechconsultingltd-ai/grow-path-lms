import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useInstitution as useTenant } from "../context";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

const STRONG = /^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const InstitutionFirstLoginPasswordChange = () => {
  const { user, updatePassword } = useAuth();
  const { tenant } = useTenant();
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!STRONG.test(pw)) {
      toast({ title: "Weak password", description: "Use at least 8 characters with a number and a symbol.", variant: "destructive" });
      return;
    }
    if (pw !== confirm) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    setBusy(true);
    const { error } = await updatePassword(pw);
    if (error) {
      setBusy(false);
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
      return;
    }
    // Fire-and-forget profile flag update so we don't block on RLS / network
    if (user) {
      supabase.from("profiles").update({ password_changed: true }).eq("user_id", user.id).then(() => {});
    }
    window.dispatchEvent(new Event("password:changed"));
    toast({ title: "Password updated" });
    setBusy(false);
    navigate("/institution/overview", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          {tenant?.logo_url ? (
            <img src={tenant.logo_url} alt={tenant.name} className="mb-2 h-12 w-12 rounded-lg object-cover" />
          ) : (
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg text-sm font-bold text-white"
                 style={{ background: tenant?.brand_color ?? "#534AB7" }}>
              {tenant?.name?.slice(0, 2).toUpperCase()}
            </div>
          )}
          <CardTitle>Set a new password</CardTitle>
          <p className="text-sm text-muted-foreground">For security, please replace your temporary password.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="pw">New password</Label>
              <Input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} required />
              <p className="mt-1 text-xs text-muted-foreground">Min 8 chars, 1 number, 1 symbol.</p>
            </div>
            <div>
              <Label htmlFor="cf">Confirm</Label>
              <Input id="cf" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Saving…" : "Continue"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default InstitutionFirstLoginPasswordChange;
