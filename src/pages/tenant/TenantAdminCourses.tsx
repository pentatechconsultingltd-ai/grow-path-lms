import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/contexts/TenantContext";
import { PageLoading } from "@/components/ui/skeletons";

interface Course { id: string; title: string; status: string; students_count: number | null; price: number; }

const TenantAdminCourses = () => {
  const { tenant } = useTenant();
  const [rows, setRows] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant) return;
    (async () => {
      const { data } = await supabase
        .from("courses")
        .select("id, title, status, students_count, price")
        .eq("tenant_id", tenant.id)
        .order("created_at", { ascending: false });
      setRows((data ?? []) as Course[]);
      setLoading(false);
    })();
  }, [tenant]);

  if (loading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Courses</h1>
        <p className="text-sm text-muted-foreground">Courses owned by {tenant?.name}.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>{rows.length} course{rows.length === 1 ? "" : "s"}</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead><TableHead>Status</TableHead>
                <TableHead className="text-right">Students</TableHead><TableHead className="text-right">Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.title}</TableCell>
                  <TableCell><Badge variant="outline">{c.status}</Badge></TableCell>
                  <TableCell className="text-right">{c.students_count ?? 0}</TableCell>
                  <TableCell className="text-right">{c.price > 0 ? `${tenant?.currency} ${c.price}` : "Free"}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">No courses yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default TenantAdminCourses;
