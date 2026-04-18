import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, BookOpen, Building2, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

interface InvitationData {
  invitation: {
    id: string;
    email: string;
    full_name: string;
    expires_at: string;
  };
  courses: { id: string; title: string; thumbnail_url: string | null }[];
  institution: { id: string; name: string } | null;
}

const AcceptInvitation = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { signIn } = useAuth();

  const [data, setData] = useState<InvitationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<"welcome" | "create">("welcome");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const { data: res, error: fnErr } = await supabase.functions.invoke(
          `accept-invitation?action=validate&token=${encodeURIComponent(token)}`,
          { method: "GET" } as any
        );
        if (fnErr || res?.error) {
          setError(res?.error ?? fnErr?.message ?? "Invalid invitation");
        } else {
          setData(res);
        }
      } catch (e: any) {
        setError(e.message ?? "Failed to load invitation");
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const handleAccept = async () => {
    if (password.length < 6) {
      toast({ title: "Password too short", description: "Must be at least 6 characters", variant: "destructive" });
      return;
    }
    if (password !== confirm) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { data: res, error: fnErr } = await supabase.functions.invoke("accept-invitation?action=accept", {
      body: { token, password },
    });
    if (fnErr || res?.error) {
      toast({ title: "Failed to create account", description: res?.error ?? fnErr?.message, variant: "destructive" });
      setSubmitting(false);
      return;
    }

    // Auto sign in
    const { error: signErr } = await signIn(res.email, password);
    setSubmitting(false);
    if (signErr) {
      toast({ title: "Account created", description: "Please log in to continue." });
      navigate("/login");
    } else {
      toast({ title: "Welcome aboard! 🎉", description: "Redirecting to your dashboard..." });
      navigate("/dashboard");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <CardTitle>Invitation Unavailable</CardTitle>
            <CardDescription>{error ?? "This invitation could not be found."}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/">
              <Button variant="outline" className="w-full">Go Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 px-4 py-12">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary">
            <GraduationCap className="h-7 w-7 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            {step === "welcome" ? `Welcome, ${data.invitation.full_name}!` : "Create your account"}
          </h1>
          <p className="text-muted-foreground mt-2">
            {step === "welcome"
              ? "You've been invited to join the learning platform"
              : "Just one step away from your courses"}
          </p>
        </div>

        {step === "welcome" && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" /> Your Invitation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium">{data.invitation.email}</span>
                </div>
                {data.institution && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Building2 className="h-4 w-4" /> Institution
                    </span>
                    <Badge variant="secondary">{data.institution.name}</Badge>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Expires</span>
                  <span>{new Date(data.invitation.expires_at).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>

            {data.courses.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary" /> Assigned Courses ({data.courses.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {data.courses.map((c) => (
                    <div key={c.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                      {c.thumbnail_url ? (
                        <img src={c.thumbnail_url} alt={c.title} className="h-12 w-16 object-cover rounded" />
                      ) : (
                        <div className="h-12 w-16 rounded bg-muted flex items-center justify-center">
                          <BookOpen className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )}
                      <span className="font-medium flex-1">{c.title}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Button size="lg" className="w-full" onClick={() => setStep("create")}>
              Accept Invitation & Create Account
            </Button>
          </>
        )}

        {step === "create" && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input value={data.invitation.full_name} disabled />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={data.invitation.email} disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pw">Password</Label>
                <Input
                  id="pw"
                  type="password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cpw">Confirm Password</Label>
                <Input
                  id="cpw"
                  type="password"
                  placeholder="Re-enter password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setStep("welcome")} disabled={submitting}>
                  Back
                </Button>
                <Button onClick={handleAccept} disabled={submitting} className="flex-1">
                  {submitting ? "Creating..." : "Create Account & Continue"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AcceptInvitation;
