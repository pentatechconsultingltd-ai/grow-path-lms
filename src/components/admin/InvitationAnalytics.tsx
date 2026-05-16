import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, Clock, Mail, TrendingUp } from "@/components/icons";

interface Props {
  invitations: Array<{
    id: string;
    email: string;
    status: string;
    created_at: string;
    accepted_at?: string | null;
    expires_at?: string;
  }>;
}

const StatCard = ({
  icon: Icon,
  label,
  value,
  hint,
  tone = "primary",
}: {
  icon: any;
  label: string;
  value: string;
  hint?: string;
  tone?: "primary" | "success" | "muted" | "warning";
}) => {
  const tones: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    muted: "bg-muted text-muted-foreground",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  };
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-5 flex items-center gap-4">
        <div className={`h-12 w-12 rounded-md flex items-center justify-center ${tones[tone]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-muted-foreground font-medium">{label}</p>
          <p className="text-2xl font-bold leading-tight">{value}</p>
          {hint && <p className="text-xs text-muted-foreground mt-0.5 truncate">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
};

export const InvitationAnalytics = ({ invitations }: Props) => {
  const [emailsDelivered, setEmailsDelivered] = useState<number | null>(null);
  const [emailsFailed, setEmailsFailed] = useState<number>(0);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("email_send_log")
        .select("status, message_id, created_at")
        .eq("template_name", "student-invitation")
        .order("created_at", { ascending: false })
        .limit(1000);

      // Deduplicate by message_id, keep latest
      const seen = new Map<string, string>();
      (data ?? []).forEach((r: any) => {
        if (r.message_id && !seen.has(r.message_id)) seen.set(r.message_id, r.status);
      });
      let sent = 0, failed = 0;
      seen.forEach((s) => {
        if (s === "sent") sent++;
        else if (s === "dlq" || s === "failed" || s === "bounced") failed++;
      });
      setEmailsDelivered(sent);
      setEmailsFailed(failed);
    })();
  }, [invitations.length]);

  const total = invitations.length;
  const accepted = invitations.filter((i) => i.status === "accepted").length;
  const pending = invitations.filter((i) => {
    const expired = i.expires_at ? new Date(i.expires_at) < new Date() : false;
    return i.status === "pending" && !expired;
  }).length;

  const acceptanceRate = total > 0 ? (accepted / total) * 100 : 0;

  const acceptedWithTimes = invitations.filter((i) => i.status === "accepted" && i.accepted_at);
  const avgMs =
    acceptedWithTimes.length > 0
      ? acceptedWithTimes.reduce(
          (sum, i) =>
            sum + (new Date(i.accepted_at!).getTime() - new Date(i.created_at).getTime()),
          0,
        ) / acceptedWithTimes.length
      : 0;

  const formatDuration = (ms: number) => {
    if (!ms) return "—";
    const hours = ms / (1000 * 60 * 60);
    if (hours < 1) return `${Math.round(ms / (1000 * 60))}m`;
    if (hours < 24) return `${hours.toFixed(1)}h`;
    return `${(hours / 24).toFixed(1)}d`;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">Invitation Analytics</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={CheckCircle2}
          tone="success"
          label="Acceptance Rate"
          value={`${acceptanceRate.toFixed(1)}%`}
          hint={`${accepted} of ${total} accepted`}
        />
        <StatCard
          icon={Clock}
          tone="primary"
          label="Avg. Time to Accept"
          value={formatDuration(avgMs)}
          hint={acceptedWithTimes.length > 0 ? `Across ${acceptedWithTimes.length} students` : "No data yet"}
        />
        <StatCard
          icon={Mail}
          tone="success"
          label="Emails Delivered"
          value={emailsDelivered === null ? "…" : String(emailsDelivered)}
          hint={emailsFailed > 0 ? `${emailsFailed} failed` : "All sends successful"}
        />
        <StatCard
          icon={Clock}
          tone="warning"
          label="Pending Invites"
          value={String(pending)}
          hint={`${total - accepted - pending} expired/revoked`}
        />
      </div>
    </div>
  );
};
