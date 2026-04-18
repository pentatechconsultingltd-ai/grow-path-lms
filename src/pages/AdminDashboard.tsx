import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Users, BookOpen, DollarSign, GraduationCap, Star, Mail, ArrowUpRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar,
} from "recharts";

interface CourseRow {
  id: string;
  title: string;
  category: string;
  students_count: number | null;
  price: number;
  rating: number | null;
  is_published: boolean;
}

const AdminDashboard = () => {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [userCount, setUserCount] = useState(0);
  const [activeUsers, setActiveUsers] = useState(0);
  const [pendingInvites, setPendingInvites] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [revenueToday, setRevenueToday] = useState(0);
  const [roleData, setRoleData] = useState([
    { name: "Students", value: 0, color: "hsl(210, 80%, 52%)" },
    { name: "Instructors", value: 0, color: "hsl(256, 65%, 45%)" },
    { name: "Admins", value: 0, color: "hsl(42, 95%, 55%)" },
  ]);
  const [growthData, setGrowthData] = useState<{ month: string; users: number; revenue: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);

      const [coursesRes, rolesRes, profilesRes, activeRes, invitesRes, purchasesRes] = await Promise.all([
        supabase.from("courses").select("id, title, category, students_count, price, rating, is_published").order("students_count", { ascending: false }),
        supabase.from("user_roles").select("role"),
        supabase.from("profiles").select("created_at"),
        supabase.from("profiles").select("user_id", { count: "exact", head: true }).gte("updated_at", sevenDaysAgo),
        supabase.from("student_invitations").select("id", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("purchases").select("amount, completed_at, created_at, status").eq("status", "completed"),
      ]);

      if (coursesRes.data) setCourses(coursesRes.data);

      if (rolesRes.data) {
        const students = rolesRes.data.filter((r) => r.role === "student").length;
        const instructors = rolesRes.data.filter((r) => r.role === "instructor").length;
        const admins = rolesRes.data.filter((r) => r.role === "admin").length;
        setUserCount(rolesRes.data.length);
        setRoleData([
          { name: "Students", value: students, color: "hsl(210, 80%, 52%)" },
          { name: "Instructors", value: instructors, color: "hsl(256, 65%, 45%)" },
          { name: "Admins", value: admins, color: "hsl(42, 95%, 55%)" },
        ]);
      }

      setActiveUsers(activeRes.count ?? 0);
      setPendingInvites(invitesRes.count ?? 0);

      const purchases = purchasesRes.data ?? [];
      const total = purchases.reduce((s, p) => s + Number(p.amount || 0), 0);
      const today = purchases
        .filter((p) => new Date(p.completed_at || p.created_at) >= todayStart)
        .reduce((s, p) => s + Number(p.amount || 0), 0);
      setRevenue(total);
      setRevenueToday(today);

      // Build 6-month user + revenue growth
      const profiles = profilesRes.data ?? [];
      const now = new Date();
      const months: { key: string; label: string; start: Date; end: Date }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        months.push({
          key: `${d.getFullYear()}-${d.getMonth()}`,
          label: d.toLocaleString("default", { month: "short" }),
          start: d,
          end,
        });
      }
      const growth = months.map((m) => ({
        month: m.label,
        users: profiles.filter((p) => {
          const c = new Date(p.created_at);
          return c >= m.start && c < m.end;
        }).length,
        revenue: purchases
          .filter((p) => {
            const c = new Date(p.completed_at || p.created_at);
            return c >= m.start && c < m.end;
          })
          .reduce((s, p) => s + Number(p.amount || 0), 0),
      }));
      setGrowthData(growth);

      setLoading(false);
    })();
  }, []);

  const publishedCourses = courses.filter((c) => c.is_published).length;
  const totalEnrollments = useMemo(() => courses.reduce((s, c) => s + (c.students_count || 0), 0), [courses]);

  const stats = [
    { icon: Users, label: "Total Users", value: userCount.toLocaleString(), sub: `${activeUsers} active (7d)`, bg: "bg-info/10", iconColor: "text-info" },
    { icon: BookOpen, label: "Total Courses", value: String(courses.length), sub: `${publishedCourses} published`, bg: "bg-primary/10", iconColor: "text-primary" },
    { icon: GraduationCap, label: "Enrollments", value: totalEnrollments.toLocaleString(), sub: "Across all courses", bg: "bg-success/10", iconColor: "text-success" },
    { icon: DollarSign, label: "Total Revenue", value: `KES ${revenue.toLocaleString()}`, sub: `KES ${revenueToday.toLocaleString()} today`, bg: "bg-warning/10", iconColor: "text-warning" },
    { icon: Mail, label: "Pending Invites", value: pendingInvites.toLocaleString(), sub: "Awaiting acceptance", bg: "bg-info/10", iconColor: "text-info" },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">Real-time platform overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  <p className="mt-1 text-2xl font-bold">{stat.value}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.bg}`}>
                  <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{stat.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base">User Growth & Revenue</CardTitle>
              <p className="text-xs text-muted-foreground">Last 6 months</p>
            </div>
            <Badge variant="secondary" className="text-xs">Live data</Badge>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={growthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: 12,
                    }}
                  />
                  <Line yAxisId="left" name="New users" type="monotone" dataKey="users" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                  <Line yAxisId="right" name="Revenue (KES)" type="monotone" dataKey="revenue" stroke="hsl(var(--info))" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">User Distribution</CardTitle>
            <p className="text-xs text-muted-foreground">By role</p>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={roleData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value" strokeWidth={0}>
                    {roleData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 space-y-2">
              {roleData.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                    <span className="text-muted-foreground">{item.name}</span>
                  </div>
                  <span className="font-medium">{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top Courses</CardTitle>
            <p className="text-xs text-muted-foreground">By enrollment</p>
          </CardHeader>
          <CardContent>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={courses.slice(0, 6).map((c) => ({ name: c.title.slice(0, 18), count: c.students_count || 0 }))} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} width={120} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Platform Health</CardTitle>
            <p className="text-xs text-muted-foreground">Key metrics</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { label: "Published Courses", value: publishedCourses, total: courses.length || 1, icon: BookOpen, color: "success" },
                { label: "Active Users (7d)", value: activeUsers, total: userCount || 1, icon: Users, color: "info" },
                { label: "Avg. Course Rating", value: courses.length ? Number((courses.reduce((s, c) => s + (c.rating || 0), 0) / courses.length).toFixed(1)) : 0, total: 5, icon: Star, color: "warning" },
              ].map((m) => (
                <div key={m.label} className="flex items-center gap-4">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg bg-${m.color}/10`}>
                    <m.icon className={`h-5 w-5 text-${m.color}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{m.label}</span>
                      <span className="font-medium">{m.value} / {m.total}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full bg-${m.color}`}
                        style={{ width: `${Math.min(100, (Number(m.value) / Number(m.total)) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Courses table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-base">All Courses</CardTitle>
            <p className="text-xs text-muted-foreground">Overview of all platform courses</p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="pb-3 pr-4 font-medium text-muted-foreground">Course</th>
                  <th className="pb-3 pr-4 font-medium text-muted-foreground">Category</th>
                  <th className="pb-3 pr-4 font-medium text-muted-foreground">Students</th>
                  <th className="pb-3 pr-4 font-medium text-muted-foreground">Price</th>
                  <th className="pb-3 pr-4 font-medium text-muted-foreground">Rating</th>
                  <th className="pb-3 font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {courses.slice(0, 10).map((course) => (
                  <tr key={course.id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg gradient-hero">
                          <BookOpen className="h-4 w-4 text-primary-foreground" />
                        </div>
                        <span className="font-medium truncate max-w-[220px]">{course.title}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{course.category}</td>
                    <td className="py-3 pr-4">{course.students_count || 0}</td>
                    <td className="py-3 pr-4">KES {course.price.toLocaleString()}</td>
                    <td className="py-3 pr-4">
                      {course.rating ? (
                        <div className="flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                          <span>{course.rating}</span>
                        </div>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="py-3">
                      <Badge
                        variant={course.is_published ? "default" : "secondary"}
                        className={course.is_published
                          ? "bg-success/10 text-success hover:bg-success/20 border-0"
                          : "bg-warning/10 text-warning hover:bg-warning/20 border-0"}
                      >
                        {course.is_published ? "Published" : "Draft"}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {courses.length === 0 && (
                  <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">No courses yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
