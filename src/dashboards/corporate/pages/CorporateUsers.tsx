import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useCorporate as useTenant } from "../context";
import { PageLoading } from "@/components/ui/skeletons";
import { roleLabel } from "@/lib/roleLabel";

interface Row { user_id: string; role: string; full_name: string | null; }

const CorporateUsers = () => {
  const { tenant } = useTenant();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant) return;
    (async () => {
      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .eq("tenant_id", tenant.id);
      const ids = (roles ?? []).map((r) => r.user_id);
      const { data: profs } = ids.length
        ? await supabase.from("profiles").select("user_id, full_name").in("user_id", ids)
        : { data: [] as { user_id: string; full_name: string | null }[] };
      const map = new Map((profs ?? []).map((p) => [p.user_id, p.full_name]));
      setRows((roles ?? []).map((r) => ({ user_id: r.user_id, role: r.role as string, full_name: map.get(r.user_id) ?? null })));
      setLoading(false);
    })();
  }, [tenant]);

  if (loading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Users</h1>
        <p className="text-sm text-muted-foreground">People in {tenant?.name}.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Members ({rows.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.user_id}>
                  <TableCell>{r.full_name || <span className="text-muted-foreground">Unnamed user</span>}</TableCell>
                  <TableCell><Badge variant="secondary">{roleLabel(r.role)}</Badge></TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow><TableCell colSpan={2} className="text-center text-sm text-muted-foreground py-8">No members yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default CorporateUsers;
