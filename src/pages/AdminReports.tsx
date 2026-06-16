import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Users, BookOpen, DollarSign, GraduationCap, Download, Building2,
} from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend,
} from "recharts";
import { PageLoading } from "@/components/ui/skeletons";
import ReportGenerator from "@/components/admin/ReportGenerator";

interface CourseRow { id: string; title: string; category: string; price: number; }
interface EnrollRow { course_id: string; enrolled_at: string; }
interface PurchaseRow { amount: number; status: string; course_id: string; completed_at: string | null; created_at: string; }
interface ProfileRow { created_at: string; }

const todayISO = () => new Date().toISOString().slice(0, 10);
const monthsAgoISO = (n: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  d.setDate(1);
  return d.toISOString().slice(0, 10);
};

const AdminReports = () => {
  const [loading, setLoading] = useState(true);
  const [tenants, setTenants] = useState<{ id: string; name: string; type: string }[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<string>("");

  // raw data (fetched once)
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollRow[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);

  // analytics date range
  const [from, setFrom] = useState<string>(monthsAgoISO(5));
  const [to, setTo] = useState<string>(todayISO());

  useEffect(() => {
    (async () => {
      const [coursesRes, enrollRes, purchasesRes, profilesRes, tenantsRes] = await Promise.all([
        supabase.from("courses").select("id, title, category, price"),
        supabase.from("enrollments").select("course_id, enrolled_at"),
        supabase.from("purchases").select("amount, status, course_id, completed_at, created_at"),
        supabase.from("profiles").select("created_at"),
        supabase.from("tenants").select("id, name, type").order("name"),
      ]);
      setCourses((coursesRes.data || []) as CourseRow[]);
      setEnrollments((enrollRes.data || []) as EnrollRow[]);
      setPurchases((purchasesRes.data || []) as PurchaseRow[]);
      setProfiles((profilesRes.data || []) as ProfileRow[]);
      setTenants((tenantsRes.data || []) as { id: string; name: string; type: string }[]);
      setLoading(false);
    })();
  }, []);

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  // Date-range boundaries (inclusive of the whole "to" day)
  const range = useMemo(() => {
    const start = new Date(from + "T00:00:00");
    const end = new Date(to + "T23:59:59");
    return { start, end };
  }, [from, to]);

  // --- Derived, date-scoped analytics ---
  const scoped = useMemo(() => {
    const inRange = (iso: string | null | undefined) => {
      if (!iso) return false;
      const d = new Date(iso);
      return d >= range.start && d <= range.end;
    };
    const enrollScoped = enrollments.filter((e) => inRange(e.enrolled_at));
    const purchasesScoped = purchases.filter(
      (p) => p.status === "completed" && inRange(p.completed_at || p.created_at)
    );
    const profilesScoped = profiles.filter((p) => inRange(p.created_at));

    // monthly buckets across the range
    const buckets: { key: string; label: string; start: Date; end: Date }[] = [];
    const cursor = new Date(range.start.getFullYear(), range.start.getMonth(), 1);
    while (cursor <= range.end) {
      const start = new Date(cursor);
      const end = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      buckets.push({
        key: `${start.getFullYear()}-${start.getMonth()}`,
        label: start.toLocaleString("default", { month: "short", year: "2-digit" }),
        start,
        end,
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }

    const trend = buckets.map((b) => ({
      month: b.label,
      enrollments: enrollScoped.filter((e) => {
        const d = new Date(e.enrolled_at);
        return d >= b.start && d < b.end;
      }).length,
      revenue: purchasesScoped
        .filter((p) => {
          const d = new Date(p.completed_at || p.created_at);
          return d >= b.start && d < b.end;
        })
        .reduce((s, p) => s + Number(p.amount || 0), 0),
    }));

    // revenue + enrollments by course category
    const catRevenue: Record<string, number> = {};
    for (const p of purchasesScoped) {
      const cat = courseMap.get(p.course_id)?.category || "Uncategorized";
      catRevenue[cat] = (catRevenue[cat] || 0) + Number(p.amount || 0);
    }
    const catEnroll: Record<string, number> = {};
    for (const e of enrollScoped) {
      const cat = courseMap.get(e.course_id)?.category || "Uncategorized";
      catEnroll[cat] = (catEnroll[cat] || 0) + 1;
    }
    const categories = Array.from(new Set([...Object.keys(catRevenue), ...Object.keys(catEnroll)]))
      .map((name) => ({ name, revenue: catRevenue[name] || 0, enrollments: catEnroll[name] || 0 }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    const revenueTotal = purchasesScoped.reduce((s, p) => s + Number(p.amount || 0), 0);

    return {
      trend,
      categories,
      kpis: {
        newUsers: profilesScoped.length,
        enrollments: enrollScoped.length,
        revenue: revenueTotal,
        paidOrders: purchasesScoped.length,
      },
    };
  }, [enrollments, purchases, profiles, courseMap, range]);

  const exportCsv = () => {
    const lines: string[] = [];
    lines.push(`Platform analytics export,${from} to ${to}`);
    lines.push("");
    lines.push("Monthly trend");
    lines.push("Month,Enrollments,Revenue (KES)");
    scoped.trend.forEach((t) => lines.push(`${t.month},${t.enrollments},${t.revenue}`));
    lines.push("");
    lines.push("By category");
    lines.push("Category,Enrollments,Revenue (KES)");
    scoped.categories.forEach((c) => lines.push(`"${c.name.replace(/"/g, '""')}",${c.enrollments},${c.revenue}`));
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `platform-analytics-${from}_to_${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <PageLoading />;

  const kpiCards = [
    { label: "New Users", value: scoped.kpis.newUsers.toLocaleString(), icon: Users, bg: "bg-info/10", color: "text-info" },
    { label: "Enrollments", value: scoped.kpis.enrollments.toLocaleString(), icon: GraduationCap, bg: "bg-success/10", color: "text-success" },
    { label: "Revenue", value: `KES ${scoped.kpis.revenue.toLocaleString()}`, icon: DollarSign, bg: "bg-warning/10", color: "text-warning" },
    { label: "Paid Orders", value: scoped.kpis.paidOrders.toLocaleString(), icon: BookOpen, bg: "bg-primary/10", color: "text-primary" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports &amp; Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Filter platform metrics by date, export them, or generate detailed per-tenant reports.
        </p>
      </div>

      <Tabs defaultValue="analytics">
        <TabsList>
          <TabsTrigger value="analytics">Platform analytics</TabsTrigger>
          <TabsTrigger value="detailed">Detailed reports</TabsTrigger>
        </TabsList>

        {/* ---------- Platform analytics ---------- */}
        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Date range</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
              <div>
                <Label className="text-xs">From</Label>
                <Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">To</Label>
                <Input type="date" value={to} min={from} max={todayISO()} onChange={(e) => setTo(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => { setFrom(monthsAgoISO(2)); setTo(todayISO()); }}>3 mo</Button>
                <Button variant="outline" size="sm" onClick={() => { setFrom(monthsAgoISO(5)); setTo(todayISO()); }}>6 mo</Button>
                <Button variant="outline" size="sm" onClick={() => { setFrom(monthsAgoISO(11)); setTo(todayISO()); }}>12 mo</Button>
              </div>
              <div className="flex justify-end">
                <Button onClick={exportCsv} variant="outline" className="gap-2">
                  <Download className="h-4 w-4" /> Export CSV
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* KPI cards (scoped to range) */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {kpiCards.map((s) => (
              <Card key={s.label}>
                <CardContent className="p-4 text-center">
                  <div className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-md ${s.bg}`}>
                    <s.icon className={`h-5 w-5 ${s.color}`} />
                  </div>
                  <p className="text-lg font-bold">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Trend */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Enrollments &amp; Revenue</CardTitle>
              <p className="text-xs text-muted-foreground">Monthly, within selected range</p>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={scoped.trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                    <Line yAxisId="left" name="Enrollments" type="monotone" dataKey="enrollments" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                    <Line yAxisId="right" name="Revenue (KES)" type="monotone" dataKey="revenue" stroke="hsl(var(--info))" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Revenue by category */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Revenue by Category</CardTitle>
                <p className="text-xs text-muted-foreground">Within selected range</p>
              </CardHeader>
              <CardContent>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={scoped.categories} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} width={110} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                      <Bar dataKey="revenue" name="Revenue (KES)" fill="hsl(var(--warning))" radius={[0, 4, 4, 0]} barSize={18} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Enrollments by category */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Enrollments by Category</CardTitle>
                <p className="text-xs text-muted-foreground">Within selected range</p>
              </CardHeader>
              <CardContent>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={scoped.categories} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} width={110} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                      <Bar dataKey="enrollments" name="Enrollments" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={18} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ---------- Detailed reports ---------- */}
        <TabsContent value="detailed" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Select tenant</CardTitle>
              <p className="text-xs text-muted-foreground">
                Generate completion, compliance and engagement reports for any tenant. Output is a downloadable PDF/CSV that can be shared or scheduled.
              </p>
            </CardHeader>
            <CardContent>
              <div className="max-w-md">
                <Label className="text-xs">Tenant</Label>
                <Select value={selectedTenant} onValueChange={setSelectedTenant}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a tenant…" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} <span className="text-muted-foreground capitalize">· {t.type}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {selectedTenant ? (
            <ReportGenerator key={selectedTenant} tenantId={selectedTenant} />
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                <Building2 className="mx-auto mb-3 h-8 w-8 opacity-40" />
                Select a tenant above to generate detailed reports.
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminReports;
