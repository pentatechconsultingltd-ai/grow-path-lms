import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users, BookOpen, DollarSign, TrendingUp, Plus, Eye, Star,
  ArrowUpRight, ArrowDownRight
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";

interface InstructorCourse {
  id: string;
  title: string;
  students_count: number | null;
  price: number;
  rating: number | null;
  is_published: boolean;
  category: string;
  created_at: string;
}

const enrollmentTrend = [
  { month: "Jan", students: 12 },
  { month: "Feb", students: 19 },
  { month: "Mar", students: 14 },
  { month: "Apr", students: 28 },
  { month: "May", students: 35 },
  { month: "Jun", students: 42 },
  { month: "Jul", students: 38 },
];

const courseStatusData = [
  { name: "Published", value: 0, color: "hsl(142, 60%, 40%)" },
  { name: "Draft", value: 0, color: "hsl(42, 95%, 55%)" },
];

const categoryData = [
  { name: "Web Dev", value: 45, color: "hsl(256, 65%, 45%)" },
  { name: "Design", value: 25, color: "hsl(210, 80%, 52%)" },
  { name: "Business", value: 20, color: "hsl(42, 95%, 55%)" },
  { name: "Other", value: 10, color: "hsl(250, 10%, 75%)" },
];

const InstructorDashboard = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<InstructorCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchCourses = async () => {
      const { data } = await supabase
        .from("courses")
        .select("id, title, students_count, price, rating, is_published, category, created_at")
        .eq("instructor_id", user.id)
        .order("created_at", { ascending: false });
      if (data) setCourses(data);
      setLoading(false);
    };
    fetchCourses();
  }, [user]);

  const totalStudents = courses.reduce((sum, c) => sum + (c.students_count || 0), 0);
  const totalRevenue = courses.reduce((sum, c) => sum + (c.students_count || 0) * c.price, 0);
  const avgRating =
    courses.length > 0
      ? (courses.reduce((sum, c) => sum + (c.rating || 0), 0) / courses.length).toFixed(1)
      : "0.0";
  const publishedCount = courses.filter((c) => c.is_published).length;
  const draftCount = courses.filter((c) => !c.is_published).length;

  courseStatusData[0].value = publishedCount;
  courseStatusData[1].value = draftCount;

  const stats = [
    {
      icon: BookOpen,
      label: "Total Courses",
      value: String(courses.length),
      change: "+2",
      up: true,
      bg: "bg-primary/10",
      iconColor: "text-primary",
    },
    {
      icon: Users,
      label: "Total Students",
      value: totalStudents.toLocaleString(),
      change: "+18%",
      up: true,
      bg: "bg-info/10",
      iconColor: "text-info",
    },
    {
      icon: DollarSign,
      label: "Revenue",
      value: `KES ${totalRevenue.toLocaleString()}`,
      change: "+12%",
      up: true,
      bg: "bg-success/10",
      iconColor: "text-success",
    },
    {
      icon: Star,
      label: "Avg Rating",
      value: avgRating,
      change: "-0.2",
      up: false,
      bg: "bg-warning/10",
      iconColor: "text-warning",
    },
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
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Instructor Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Here's what's going on with your courses right now
          </p>
        </div>
        <Button asChild>
          <Link to="/instructor/create-course">
            <Plus className="mr-1 h-4 w-4" /> Create Course
          </Link>
        </Button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              <div className="mt-3 flex items-center gap-1 text-xs">
                {stat.up ? (
                  <ArrowUpRight className="h-3 w-3 text-success" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 text-destructive" />
                )}
                <span className={stat.up ? "text-success" : "text-destructive"}>{stat.change}</span>
                <span className="text-muted-foreground">vs last month</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Line chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base">Enrollment Trend</CardTitle>
              <p className="text-xs text-muted-foreground">Students enrolled over time</p>
            </div>
            <Badge variant="secondary" className="text-xs">Last 7 months</Badge>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={enrollmentTrend}>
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
                  <Line
                    type="monotone"
                    dataKey="students"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "hsl(var(--primary))" }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Pie chart - course status */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Course Status</CardTitle>
            <p className="text-xs text-muted-foreground">Published vs Draft</p>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={courseStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {courseStatusData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 space-y-2">
              {courseStatusData.map((item) => (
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

      {/* Courses table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-base">Your Courses</CardTitle>
            <p className="text-xs text-muted-foreground">Manage and monitor your courses</p>
          </div>
        </CardHeader>
        <CardContent>
          {courses.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
              <p className="font-medium">No courses yet</p>
              <p className="text-sm text-muted-foreground mt-1">Create your first course to start teaching</p>
              <Button className="mt-4" asChild>
                <Link to="/instructor/create-course">
                  <Plus className="mr-1 h-4 w-4" /> Create Course
                </Link>
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">Course</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">Category</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">Students</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">Revenue</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">Rating</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">Status</th>
                    <th className="pb-3 font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course) => (
                    <tr key={course.id} className="border-b border-border/50 last:border-0">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg gradient-hero">
                            <BookOpen className="h-4 w-4 text-primary-foreground" />
                          </div>
                          <span className="font-medium truncate max-w-[200px]">{course.title}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">{course.category}</td>
                      <td className="py-3 pr-4">{course.students_count || 0}</td>
                      <td className="py-3 pr-4">KES {((course.students_count || 0) * course.price).toLocaleString()}</td>
                      <td className="py-3 pr-4">
                        {course.rating ? (
                          <div className="flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                            <span>{course.rating}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={course.is_published ? "default" : "secondary"}
                          className={
                            course.is_published
                              ? "bg-success/10 text-success hover:bg-success/20 border-0"
                              : "bg-warning/10 text-warning hover:bg-warning/20 border-0"
                          }
                        >
                          {course.is_published ? "Published" : "Draft"}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <Button size="sm" variant="ghost" asChild className="h-8 px-3">
                          <Link to={`/courses/${course.id}`}>
                            <Eye className="mr-1 h-3 w-3" /> View
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default InstructorDashboard;
