import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GraduationCap } from "@/components/icons";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/contexts/TenantContext";
import { useAuthDialog } from "@/contexts/AuthDialogContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const AuthDialog = () => {
  const { open, mode, setMode, closeAuthDialog } = useAuthDialog();
  const { signIn, signUp } = useAuth();
  const { tenant } = useTenant();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Signup state (student-only public signup)
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("");
  const [message, setMessage] = useState("");
  const [signupLoading, setSignupLoading] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    setLoginLoading(true);
    const { error } = await signIn(loginEmail, loginPassword);
    if (error) {
      setLoginLoading(false);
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
        destination = "/trainee/dashboard";
      }
    }
    setLoginLoading(false);
    closeAuthDialog();
    const pending = typeof window !== "undefined" ? sessionStorage.getItem("postAuthRedirect") : null;
    if (pending) {
      sessionStorage.removeItem("postAuthRedirect");
      navigate(pending);
      return;
    }
    navigate(destination);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) return;
    if (password.length < 6) {
      toast({ title: "Password too short", description: "Must be at least 6 characters", variant: "destructive" });
      return;
    }
    setSignupLoading(true);

    // Tenant subdomain: register as pending membership request.
    if (tenant) {
      const { error: authError } = await signUp(email, password, name, "student");
      if (authError) {
        setSignupLoading(false);
        toast({ title: "Signup failed", description: authError.message, variant: "destructive" });
        return;
      }
      // Capture auth user id if a session was created (auto-confirm).
      const { data: { user } } = await supabase.auth.getUser();
      const { error: reqError } = await supabase
        .from("tenant_signup_requests")
        .insert({
          tenant_id: tenant.id,
          user_id: user?.id ?? null,
          email,
          full_name: name,
          phone: phone || null,
          department: department || null,
          message: message || null,
        });
      setSignupLoading(false);
      if (reqError) {
        toast({ title: "Request not saved", description: reqError.message, variant: "destructive" });
        return;
      }
      setRequestSent(true);
      return;
    }

    // Public (root domain) signup, student account.
    const { error } = await signUp(email, password, name, "student");
    setSignupLoading(false);
    if (error) {
      toast({ title: "Signup failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Check your email", description: "We sent you a verification link to confirm your account." });
    setMode("login");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? null : closeAuthDialog())}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <div className="px-6 pt-6 pb-2 text-center">
          {tenant?.logo_url ? (
            <img
              src={tenant.logo_url}
              alt={`${tenant.name} logo`}
              className="mx-auto mb-3 h-14 w-auto object-contain"
            />
          ) : (
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-md gradient-primary">
              <GraduationCap className="h-6 w-6 text-primary-foreground" />
            </div>
          )}
          <h2 className="text-lg font-semibold">
            {tenant ? `Welcome to ${tenant.name}` : mode === "login" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {mode === "login" ? "Log in to continue learning" : "Join GrowPath as a student"}
          </p>
        </div>

        <Tabs value={mode} onValueChange={(v) => setMode(v as "login" | "signup")} className="w-full px-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Log in</TabsTrigger>
            <TabsTrigger value="signup">{tenant ? "Request access" : "Sign up"}</TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="pt-4 pb-6">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="auth-login-email">Email</Label>
                <Input
                  id="auth-login-email"
                  type="email"
                  placeholder="you@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-login-password">Password</Label>
                  <Link
                    to="/forgot-password"
                    onClick={closeAuthDialog}
                    className="text-xs text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="auth-login-password"
                  type="password"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>
              <Button className="w-full" size="lg" type="submit" disabled={loginLoading}>
                {loginLoading ? "Logging in..." : "Log in"}
              </Button>
              {!tenant && (
                <p className="text-center text-sm text-muted-foreground">
                  Don't have an account?{" "}
                  <button
                    type="button"
                    className="text-primary hover:underline font-medium"
                    onClick={() => setMode("signup")}
                  >
                    Sign up
                  </button>
                </p>
              )}
            </form>
          </TabsContent>

          <TabsContent value="signup" className="pt-4 pb-6">
            {requestSent ? (
              <div className="space-y-3 text-center py-4">
                <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl">✓</div>
                <h3 className="font-semibold text-base">Request submitted</h3>
                <p className="text-sm text-muted-foreground">
                  Your request to join <span className="font-medium">{tenant?.name}</span> is pending approval by the organisation admin. You'll be notified by email once approved.
                </p>
                <Button variant="outline" className="w-full" onClick={closeAuthDialog}>Close</Button>
              </div>
            ) : (
            <form onSubmit={handleSignup} className="space-y-4">
              {tenant && (
                <p className="text-xs text-muted-foreground rounded-md bg-muted/50 p-2 leading-relaxed">
                  Joining <span className="font-medium text-foreground">{tenant.name}</span>. Your request will be reviewed by the organisation admin before you can access courses.
                </p>
              )}
              <div className="space-y-2">
                <Label htmlFor="auth-signup-name">Full Name</Label>
                <Input id="auth-signup-name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="auth-signup-email">Email</Label>
                <Input id="auth-signup-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="auth-signup-password">Password</Label>
                <Input id="auth-signup-password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              {tenant && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-2">
                      <Label htmlFor="auth-signup-phone">Phone <span className="text-muted-foreground">(optional)</span></Label>
                      <Input id="auth-signup-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="auth-signup-dept">Department <span className="text-muted-foreground">(optional)</span></Label>
                      <Input id="auth-signup-dept" value={department} onChange={(e) => setDepartment(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="auth-signup-msg">Message to admin <span className="text-muted-foreground">(optional)</span></Label>
                    <Input id="auth-signup-msg" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Why you'd like to join" />
                  </div>
                </>
              )}
              <Button className="w-full" size="lg" type="submit" disabled={signupLoading}>
                {signupLoading ? (tenant ? "Submitting..." : "Creating account...") : (tenant ? "Submit request" : "Create student account")}
              </Button>
              {!tenant && (
                <p className="text-center text-[11px] text-muted-foreground leading-relaxed">
                  Instructors and learners in Institutions, Corporates, or NGOs are added by their organisation admin, not through this form.
                </p>
              )}
              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <button type="button" className="text-primary hover:underline font-medium" onClick={() => setMode("login")}>
                  Log in
                </button>
              </p>
            </form>
            )}
          </TabsContent>
        </Tabs>

        {tenant && (
          <div className="pb-4 text-center text-[11px] text-muted-foreground">
            Powered by <span className="font-medium">GrowPath</span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AuthDialog;
