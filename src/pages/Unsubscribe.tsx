import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, AlertCircle, Loader2, MailX } from "lucide-react";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

const Unsubscribe = () => {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [state, setState] = useState<"loading" | "valid" | "invalid" | "already" | "submitting" | "done" | "error">("loading");

  useEffect(() => {
    if (!token) { setState("invalid"); return; }
    (async () => {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`,
          { headers: { apikey: SUPABASE_ANON } }
        );
        const data = await res.json();
        if (data.valid) setState("valid");
        else if (data.reason === "already_unsubscribed") setState("already");
        else setState("invalid");
      } catch {
        setState("invalid");
      }
    })();
  }, [token]);

  const confirm = async () => {
    setState("submitting");
    const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", { body: { token } });
    if (error) { setState("error"); return; }
    if (data?.success || data?.reason === "already_unsubscribed") setState("done");
    else setState("error");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-b from-background to-muted/30">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            {state === "loading" || state === "submitting" ? <Loader2 className="h-6 w-6 text-primary animate-spin" />
              : state === "done" || state === "already" ? <CheckCircle2 className="h-6 w-6 text-primary" />
              : state === "valid" ? <MailX className="h-6 w-6 text-primary" />
              : <AlertCircle className="h-6 w-6 text-destructive" />}
          </div>
          <CardTitle>
            {state === "loading" && "Checking link..."}
            {state === "valid" && "Unsubscribe from emails?"}
            {state === "submitting" && "Processing..."}
            {state === "done" && "You're unsubscribed"}
            {state === "already" && "Already unsubscribed"}
            {state === "invalid" && "Invalid link"}
            {state === "error" && "Something went wrong"}
          </CardTitle>
          <CardDescription>
            {state === "valid" && "Click below to confirm. You won't receive non-essential emails from us anymore."}
            {state === "done" && "We've removed you from our mailing list."}
            {state === "already" && "This email is already on our suppression list."}
            {state === "invalid" && "This unsubscribe link is invalid or has expired."}
            {state === "error" && "Please try again later."}
          </CardDescription>
        </CardHeader>
        {state === "valid" && (
          <CardContent>
            <Button className="w-full" onClick={confirm}>Confirm Unsubscribe</Button>
          </CardContent>
        )}
      </Card>
    </div>
  );
};

export default Unsubscribe;
