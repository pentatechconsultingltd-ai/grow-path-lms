import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle2 } from "@/components/icons";
import { toast } from "@/hooks/use-toast";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID as string;
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

const CorporateJoin = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ tenant: string; cohort: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${SUPABASE_URL || `https://${PROJECT_ID}.supabase.co`}/functions/v1/corporate-join`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": ANON, "Authorization": `Bearer ${ANON}` },
        body: JSON.stringify({ token, email, full_name: fullName, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not join");
      setSuccess({ tenant: data.tenant?.name, cohort: data.cohort?.name });
      toast({ title: "Welcome!", description: `You're enrolled in ${data.cohort?.name}` });
      setTimeout(() => navigate("/login"), 2500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Join your training cohort</CardTitle>
          <p className="text-sm text-muted-foreground">Create your trainee account to get started.</p>
        </CardHeader>
        <CardContent>
          {success ? (
            <div className="space-y-3 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <p className="font-medium">Welcome to {success.tenant}</p>
              <p className="text-sm text-muted-foreground">You've been enrolled in <strong>{success.cohort}</strong>. Redirecting to login…</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
              <div><Label>Full name</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} required /></div>
              <div><Label>Work email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              <div>
                <Label>Password</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
                <p className="mt-1 text-xs text-muted-foreground">At least 8 characters.</p>
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Join cohort
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CorporateJoin;
