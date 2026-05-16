import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentSessionKey } from "@/lib/sessionTracking";
import { toast } from "@/hooks/use-toast";
import { Shield, Monitor, Smartphone, LogOut } from "@/components/icons";

interface SessionRow {
  id: string;
  session_key: string;
  device: string | null;
  browser: string | null;
  os: string | null;
  created_at: string;
  last_active_at: string;
}

const formatWhen = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : "—");

export const SecuritySection = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const currentKey = getCurrentSessionKey();

  const loadSessions = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_sessions")
      .select("id, session_key, device, browser, os, created_at, last_active_at")
      .eq("user_id", user.id)
      .order("last_active_at", { ascending: false });
    setSessions((data ?? []) as SessionRow[]);
    setLoading(false);
  };

  useEffect(() => { loadSessions(); /* eslint-disable-next-line */ }, [user?.id]);

  const signOutOthers = async () => {
    if (!user) return;
    setSigningOut(true);
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); setSigningOut(false); return; }
    await supabase.from("user_sessions").delete().eq("user_id", user.id).neq("session_key", currentKey);
    toast({ title: "Other devices signed out" });
    setSigningOut(false);
    loadSessions();
  };

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Shield className="h-4 w-4" /> Security</CardTitle></CardHeader>
      <CardContent className="space-y-5 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Last sign in</span>
          <span>{formatWhen(user?.last_sign_in_at)}</span>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="font-medium">Active sessions</span>
            <Button
              size="sm"
              variant="outline"
              onClick={signOutOthers}
              disabled={signingOut || sessions.filter((s) => s.session_key !== currentKey).length === 0}
            >
              <LogOut className="mr-2 h-3.5 w-3.5" />
              Sign out all other devices
            </Button>
          </div>
          {loading ? (
            <div className="space-y-2"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div>
          ) : sessions.length === 0 ? (
            <p className="rounded-md border bg-muted/30 p-4 text-center text-muted-foreground">
              No tracked sessions yet — sign out and back in to register this device.
            </p>
          ) : (
            <ul className="divide-y rounded-md border">
              {sessions.map((s) => {
                const isCurrent = s.session_key === currentKey;
                const Icon = s.device === "Mobile" ? Smartphone : Monitor;
                return (
                  <li key={s.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">
                          {s.browser || "Browser"} on {s.os || "Device"}
                          {isCurrent && <Badge variant="secondary" className="ml-2">This device</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground">Last active {formatWhen(s.last_active_at)}</div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
