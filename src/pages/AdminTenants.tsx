import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { PageLoading } from "@/components/ui/skeletons";
import { Plus, Building2, Users, DollarSign, BookOpen, Award } from "@/components/icons";
import { TENANT_PLAN_LABEL, TENANT_TYPE_LABEL } from "@/lib/tenant";

interface TenantRow {
  id: string;
  name: string;
  slug: string;
  type: string;
  plan: string;
  status: string;
  seat_limit: number;
  monthly_amount: number;
  custom_domain: string | null;
}

const ROOT_DOMAIN = "cloudproject.click";

const AdminTenants = () => {
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    activeTenants: 0,
    totalLearners: 0,
    activeCourses: 0,
    certsIssued: 0,
    mrr: 0,
  });

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    const [{ data: t }, { count: learners }, { count: courses }, { count: certs }] = await Promise.all([
      supabase.from("tenants").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("courses").select("id", { count: "exact", head: true }).eq("is_published", true),
      supabase.from("certificates").select("id", { count: "exact", head: true }),
    ]);
    const list = (t || []) as TenantRow[];
    setTenants(list);
    setStats({
      activeTenants: list.filter((x) => x.status === "active").length,
      totalLearners: learners || 0,
      activeCourses: courses || 0,
      certsIssued: certs || 0,
      mrr: list.reduce((sum, x) => sum + (Number(x.monthly_amount) || 0), 0),
    });
    setLoading(false);
  };

  if (loading) return <div className="flex justify-center py-16"><PageLoading /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Platform overview</h1>
          <p className="text-sm text-muted-foreground">Manage all tenants on your platform.</p>
        </div>
        <Button asChild>
          <Link to="/admin/tenants/new"><Plus className="h-4 w-4 mr-1" />New tenant</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Building2} label="Active tenants" value={stats.activeTenants} />
        <StatCard icon={Users} label="Total learners" value={stats.totalLearners.toLocaleString()} />
        <StatCard icon={DollarSign} label="MRR (KES)" value={stats.mrr.toLocaleString()} />
        <StatCard icon={BookOpen} label="Active courses" value={stats.activeCourses} />
        <StatCard icon={Award} label="Cert. issued" value={stats.certsIssued} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tenants</CardTitle>
        </CardHeader>
        <CardContent>
          {tenants.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No tenants yet. Create your first one to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Subdomain</TableHead>
                  <TableHead>Seats</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{TENANT_TYPE_LABEL[t.type]}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {t.custom_domain || `${t.slug}.${ROOT_DOMAIN}`}
                    </TableCell>
                    <TableCell>{t.seat_limit.toLocaleString()}</TableCell>
                    <TableCell>{TENANT_PLAN_LABEL[t.plan]}</TableCell>
                    <TableCell>
                      <Badge variant={t.status === "active" ? "default" : "outline"}>
                        {t.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link to={`/admin/tenants/${t.id}`}>Manage</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value }: { icon: any; label: string; value: number | string }) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-primary/10 p-2"><Icon className="h-4 w-4 text-primary" /></div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-lg font-bold">{value}</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

export default AdminTenants;
