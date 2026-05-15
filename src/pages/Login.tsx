import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { GraduationCap } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/contexts/TenantContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const { tenant } = useTenant();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    const { error } = await signIn(email, password);
    if (error) {
      setLoading(false);
      toast({ title: "Login failed", description: error.message, variant: "destructive" });
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    let destination = "/dashboard";
    if (user) {
      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role, tenant_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (roleRow?.role === "instructor") destination = "/instructor/dashboard";
      else if (roleRow?.role === "super_admin" || roleRow?.role === "admin") destination = "/admin/dashboard";
      else if (roleRow?.role === "tenant_admin") {
        const { data: t } = roleRow.tenant_id
          ? await supabase.from("tenants").select("type").eq("id", roleRow.tenant_id).maybeSingle()
          : { data: null as { type?: string } | null };
        const type = t?.type;
        destination = type === "institution" || type === "corporate" || type === "ngo" || type === "individual"
          ? `/${type}/overview`
          : "/tenant/dashboard";
      } else if (roleRow?.role === "student" && tenant) {
        // Trainees logging in on a tenant subdomain land on the branded trainee dashboard.
        destination = "/trainee/dashboard";
      }
    }
    setLoading(false);
    navigate(destination);
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          {tenant?.logo_url ? (
            <img
              src={tenant.logo_url}
              alt={`${tenant.name} logo`}
              className="mx-auto mb-3 h-14 w-auto object-contain"
            />
          ) : (
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl gradient-primary">
              <GraduationCap className="h-6 w-6 text-primary-foreground" />
            </div>
          )}
          <CardTitle>{tenant ? `Welcome to ${tenant.name}` : "Welcome back"}</CardTitle>
          <CardDescription>Log in to continue learning</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link to="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>
              </div>
              <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <Button className="w-full" size="lg" type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Log in"}
            </Button>
            {!tenant && (
              <p className="text-center text-sm text-muted-foreground">
                Don't have an account?{" "}
                <Link to="/signup" className="text-primary hover:underline font-medium">Sign up</Link>
              </p>
            )}
          </form>
        </CardContent>
        {tenant && (
          <div className="pb-4 text-center text-[11px] text-muted-foreground">
            Powered by <span className="font-medium">GrowPath</span>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Login;
