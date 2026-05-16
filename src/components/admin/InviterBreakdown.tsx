import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Users } from "@/components/icons";

interface Invitation {
  id: string;
  status: string;
  invited_by: string;
  created_at: string;
  accepted_at?: string | null;
  full_name: string;
  email: string;
}

interface Profile { user_id: string; full_name: string | null; }

interface Props {
  invitations: Invitation[];
  inviters: Profile[];
  inviterRoles: Record<string, "admin" | "instructor" | undefined>;
}

export const InviterBreakdown = ({ invitations, inviters, inviterRoles }: Props) => {
  const rows = useMemo(() => {
    const grouped = new Map<string, Invitation[]>();
    for (const inv of invitations) {
      const arr = grouped.get(inv.invited_by) ?? [];
      arr.push(inv);
      grouped.set(inv.invited_by, arr);
    }
    return Array.from(grouped.entries()).map(([uid, list]) => {
      const accepted = list.filter((i) => i.status === "accepted").length;
      const pending = list.filter((i) => i.status === "pending").length;
      const profile = inviters.find((p) => p.user_id === uid);
      return {
        userId: uid,
        name: profile?.full_name ?? "Unknown",
        role: inviterRoles[uid] ?? "unknown",
        total: list.length,
        accepted,
        pending,
        rate: list.length ? Math.round((accepted / list.length) * 100) : 0,
        students: list.filter((i) => i.status === "accepted").map((i) => `${i.full_name} (${i.email})`),
      };
    }).sort((a, b) => b.total - a.total);
  }, [invitations, inviters, inviterRoles]);

  if (!rows.length) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" /> Per-Inviter Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Inviter</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Sent</TableHead>
              <TableHead className="text-right">Accepted</TableHead>
              <TableHead className="text-right">Pending</TableHead>
              <TableHead className="text-right">Acceptance Rate</TableHead>
              <TableHead>Enrolled Students</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.userId}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell><Badge variant={r.role === "admin" ? "default" : "secondary"}>{r.role}</Badge></TableCell>
                <TableCell className="text-right">{r.total}</TableCell>
                <TableCell className="text-right text-primary font-semibold">{r.accepted}</TableCell>
                <TableCell className="text-right">{r.pending}</TableCell>
                <TableCell className="text-right">{r.rate}%</TableCell>
                <TableCell className="text-xs text-muted-foreground max-w-md">
                  {r.students.length ? (
                    <details>
                      <summary className="cursor-pointer">View {r.students.length}</summary>
                      <ul className="mt-1 space-y-0.5">
                        {r.students.map((s, i) => <li key={i}>• {s}</li>)}
                      </ul>
                    </details>
                  ) : <span className="text-muted-foreground/60">—</span>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
