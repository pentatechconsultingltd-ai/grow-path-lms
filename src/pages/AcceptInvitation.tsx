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
import {
  GraduationCap, BookOpen, Building2, CheckCircle2, AlertCircle, Loader2, Sparkles, ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface InvitationData {
  invitation: { id: string; email: string; full_name: string; expires_at: string };
  courses: { id: string; title: string; thumbnail_url: string | null }[];
  institution: { id: string; name: string } | null;
}

type Step = 0 | 1 | 2; // 0=Accept, 1=Create, 2=Start Learning

const STEPS = [
  { label: "Accept Invite", icon: CheckCircle2 },
  { label: "Create Account", icon: GraduationCap },
  { label: "Start Learning", icon: Sparkles },
];

const Stepper = ({ current }: { current: Step }) => (
  <div className="flex items-center justify-center gap-2 sm:gap-4 mb-8">
    {STEPS.map((s, i) => {
      const Icon = s.icon;
      const done = i < current;
      const active = i === current;
      return (
        <div key={i} className="flex items-center gap-2 sm:gap-4">
          <div className="flex flex-col items-center gap-1">
            <div className={cn(
              "h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center transition-all",
              active && "bg-primary text-primary-foreground ring-4 ring-primary/20 scale-110",
              done && "bg-primary/90 text-primary-foreground",
              !active && !done && "bg-muted text-muted-foreground",
            )}>
              <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className={cn(
              "text-[10px] sm:text-xs font-medium hidden sm:block",
              active ? "text-foreground" : "text-muted-foreground",
            )}>{s.label}</span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={cn(
              "h-0.5 w-8 sm:w-12 rounded transition-colors",
              i < current ? "bg-primary" : "bg-muted",
            )} />
          )}
        </div>
      );
    })}
  </div>
);

const AcceptInvitation = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { signIn } = useAuth();

  const [data, setData] = useState<InvitationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<Step>(0);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const { data: res, error: fnErr } = await supabase.functions.invoke(
          `accept-invitation?action=validate&token=${encodeURIComponent(token)}`, { method: "GET" } as any
        );
        if (fnErr || res?.error) setError(res?.error ?? fnErr?.message ?? "Invalid invitation");
        else setData(res);
      } catch (e: any) {
        setError(e.message ?? "Failed to load invitation");
      } finally { setLoading(false); }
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
    // Success → step 2
    setStep(2);
    // Auto-sign-in in background
    const { error: signErr } = await signIn(res.email, password);
    setSubmitting(false);
    if (signErr) {
      setTimeout(() => navigate("/login"), 2500);
    } else {
      setTimeout(() => navigate("/dashboard"), 2500);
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
      <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-b from-background to-muted/30">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <CardTitle>Invitation Unavailable</CardTitle>
            <CardDescription>{error ?? "This invitation could not be found."}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link to="/login"><Button variant="outline" className="w-full">Sign In Instead</Button></Link>
            <Link to="/"><Button variant="ghost" className="w-full">Go Home</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30 px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary shadow-lg">
            <GraduationCap className="h-7 w-7 text-primary-foreground" />
          </div>
        </div>

        <Stepper current={step} />

        {/* Step 0: Accept */}
        {step === 0 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500">
            <div className="text-center">
              <h1 className="text-3xl font-bold tracking-tight">Welcome, {data.invitation.full_name}! 👋</h1>
              <p className="text-muted-foreground mt-2">You've been invited to join the learning platform</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" /> Your Invitation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span className="font-medium">{data.invitation.email}</span></div>
                {data.institution && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground flex items-center gap-1"><Building2 className="h-4 w-4" /> Institution</span>
                    <Badge variant="secondary">{data.institution.name}</Badge>
                  </div>
                )}
                <div className="flex justify-between"><span className="text-muted-foreground">Expires</span><span>{new Date(data.invitation.expires_at).toLocaleString()}</span></div>
              </CardContent>
            </Card>

            {data.courses.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary" /> Your Courses ({data.courses.length})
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

            <Button size="lg" className="w-full" onClick={() => setStep(1)}>
              Accept & Continue <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}

        {/* Step 1: Create Account */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500">
            <div className="text-center">
              <h1 className="text-3xl font-bold tracking-tight">Create your account</h1>
              <p className="text-muted-foreground mt-2">Just one step away from your courses</p>
            </div>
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
                  <Input id="pw" type="password" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cpw">Confirm Password</Label>
                  <Input id="cpw" type="password" placeholder="Re-enter password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button variant="outline" onClick={() => setStep(0)} disabled={submitting}>Back</Button>
                  <Button onClick={handleAccept} disabled={submitting} className="flex-1">
                    {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Creating...</> : <>Create Account <ArrowRight className="h-4 w-4 ml-2" /></>}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 2: Success */}
        {step === 2 && (
          <div className="text-center space-y-6 animate-in fade-in zoom-in-95 duration-700">
            <div className="relative mx-auto w-24 h-24">
              <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" />
              <div className="relative h-24 w-24 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-xl">
                <CheckCircle2 className="h-12 w-12 text-primary-foreground" />
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">You're all set! 🎉</h1>
              <p className="text-muted-foreground mt-2 text-lg">
                You're now enrolled and ready to start learning
              </p>
            </div>
            {data.courses.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {data.courses.length} {data.courses.length === 1 ? "course is" : "courses are"} waiting for you in <strong>My Learning</strong>
              </p>
            )}
            <div className="flex justify-center gap-2 pt-2">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Taking you to your dashboard...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AcceptInvitation;
