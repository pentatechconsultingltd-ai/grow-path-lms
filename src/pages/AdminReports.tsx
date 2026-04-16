import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Users, BookOpen, DollarSign, GraduationCap, TrendingUp, Building2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from "recharts";

const COLORS = [
  "hsl(210, 80%, 52%)", "hsl(256, 65%, 45%)", "hsl(42, 95%, 55%)",
  "hsl(160, 60%, 45%)", "hsl(340, 70%, 50%)", "hsl(30, 80%, 55%)",
];

const AdminReports = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0, totalCourses: 0, totalEnrollments: 0, totalRevenue: 0, totalInstitutions: 0,
  });
  const [roleData, setRoleData] = useState<{ name: string; value: number }[]>([]);
  const [categoryData, setCategoryData] = useState<{ name: string; count: number }[]>([]);
  const [monthlyEnrollments, setMonthlyEnrollments] = useState<{ month: string; count: number }[]>([]);
  const [topCourses, setTopCourses] = useState<{ title: string; students: number; revenue: number }[]>([]);

  useEffect(() => {
    const fetchAll = async () => {
      const [rolesRes, coursesRes, enrollRes, purchasesRes, instRes] = await Promise.all([
        supabase.from("user_roles").select("role"),
        supabase.from("courses").select("id, title, category, students_count, price"),
        supabase.from("enrollments").select("id, enrolled_at"),
        supabase.from("purchases").select("amount, status"),
        supabase.from("institutions").select("id"),
      ]);

      const roles = rolesRes.data || [];
      const courses = coursesRes.data || [];
      const enrollments = enrollRes.data || [];
      const purchases = purchasesRes.data || [];
      const institutions = instRes.data || [];

      // Stats
      const completedRevenue = purchases.filter((p) => p.status === "completed").reduce((s, p) => s + p.amount, 0);
      setStats({
        totalUsers: roles.length,
        totalCourses: courses.length,
        totalEnrollments: enrollments.length,
        totalRevenue: completedRevenue,
        totalInstitutions: institutions.length,
      });

      // Role distribution
      const roleCounts: Record<string, number> = {};
      roles.forEach((r) => { roleCounts[r.role] = (roleCounts[r.role] || 0) + 1; });
      setRoleData(Object.entries(roleCounts).map(([name, value]) => ({ name, value })));

      // Category distribution
      const catCounts: Record<string, number> = {};
      courses.forEach((c) => { catCounts[c.category] = (catCounts[c.category] || 0) + 1; });
      setCategoryData(
        Object.entries(catCounts)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8)
      );

      // Monthly enrollments (last 6 months)
      const now = new Date();
      const monthlyMap: Record<string, number> = {};
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = d.toLocaleString("default", { month: "short", year: "2-digit" });
        monthlyMap[key] = 0;
      }
      enrollments.forEach((e) => {
        const d = new Date(e.enrolled_at);
        const key = d.toLocaleString("default", { month: "short", year: "2-digit" });
        if (key in monthlyMap) monthlyMap[key]++;
      });
      setMonthlyEnrollments(Object.entries(monthlyMap).map(([month, count]) => ({ month, count })));

      // Top courses
      setTopCourses(
        courses
          .sort((a, b) => (b.students_count || 0) - (a.students_count || 0))
          .slice(0, 5)
          .map((c) => ({
            title: c.title.length > 30 ? c.title.slice(0, 30) + "…" : c.title,
            students: c.students_count || 0,
            revenue: (c.students_count || 0) * c.price,
          }))
      );

      setLoading(false);
    };
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const summaryCards = [
    { label: "Users", value: stats.totalUsers, icon: Users, bg: "bg-info/10", color: "text-info" },
    { label: "Courses", value: stats.totalCourses, icon: BookOpen, bg: "bg-primary/10", color: "text-primary" },
    { label: "Enrollments", value: stats.totalEnrollments, icon: GraduationCap, bg: "bg-success/10", color: "text-success" },
    { label: "Revenue", value: `KES ${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, bg: "bg-warning/10", color: "text-warning" },
    { label: "Institutions", value: stats.totalInstitutions, icon: Building2, bg: "bg-primary/10", color: "text-primary" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
        <p className="text-sm text-muted-foreground">Platform-wide insights and trends</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {summaryCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 text-center">
              <div className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl ${s.bg}`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
              <p className="text-lg font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Enrollment trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Enrollment Trend</CardTitle>
            <p className="text-xs text-muted-foreground">Last 6 months</p>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyEnrollments}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: 12,
                    }}
                  />
                  <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* User distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">User Distribution</CardTitle>
            <p className="text-xs text-muted-foreground">By role</p>
          </CardHeader>
          <CardContent>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={roleData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" strokeWidth={0}>
                    {roleData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Categories */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Courses by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} width={100} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top courses */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top Courses</CardTitle>
            <p className="text-xs text-muted-foreground">By enrollment count</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topCourses.map((c, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{c.title}</p>
                    <p className="text-xs text-muted-foreground">{c.students} students · KES {c.revenue.toLocaleString()}</p>
                  </div>
                  <Badge variant="secondary" className="text-xs shrink-0">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    {c.students}
                  </Badge>
                </div>
              ))}
              {topCourses.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No course data yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminReports;
