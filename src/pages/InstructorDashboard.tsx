import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, BookOpen, DollarSign, TrendingUp, Plus, BarChart3 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface InstructorCourse {
  id: string;
  title: string;
  students_count: number | null;
  price: number;
  rating: number | null;
  is_published: boolean;
}

const InstructorDashboard = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<InstructorCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchCourses = async () => {
      const { data } = await supabase
        .from("courses")
        .select("id, title, students_count, price, rating, is_published")
        .eq("instructor_id", user.id)
        .order("created_at", { ascending: false });
      if (data) setCourses(data);
      setLoading(false);
    };
    fetchCourses();
  }, [user]);

  const totalStudents = courses.reduce((sum, c) => sum + (c.students_count || 0), 0);
  const totalRevenue = courses.reduce((sum, c) => sum + (c.students_count || 0) * c.price, 0);
  const avgRating = courses.length > 0
    ? (courses.reduce((sum, c) => sum + (c.rating || 0), 0) / courses.length).toFixed(1)
    : "—";

  const stats = [
    { icon: BookOpen, label: "Courses", value: String(courses.length), trend: "" },
    { icon: Users, label: "Students", value: totalStudents.toLocaleString(), trend: "" },
    { icon: DollarSign, label: "Revenue", value: `KES ${totalRevenue.toLocaleString()}`, trend: "" },
    { icon: TrendingUp, label: "Avg Rating", value: avgRating, trend: "" },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="py-8 md:py-12">
      <div className="container">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold md:text-3xl">Instructor Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">Manage your courses and track performance</p>
          </div>
          <Button asChild>
            <Link to="/instructor/create-course">
              <Plus className="h-4 w-4 mr-1" /> Create Course
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 mb-8">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <stat.icon className="h-4 w-4 text-primary" />
                  <span className="text-xs text-muted-foreground">{stat.label}</span>
                </div>
                <p className="text-2xl font-bold">{stat.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg">Your Courses</CardTitle>
          </CardHeader>
          <CardContent>
            {courses.length === 0 ? (
              <div className="rounded-lg border p-8 text-center">
                <BookOpen className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                <p className="font-medium">No courses yet</p>
                <p className="text-sm text-muted-foreground mt-1">Create your first course to start teaching</p>
                <Button className="mt-4" asChild>
                  <Link to="/instructor/create-course"><Plus className="h-4 w-4 mr-1" /> Create Course</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {courses.map((course) => (
                  <div key={course.id} className="flex items-center gap-4 rounded-lg border p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg gradient-hero">
                      <BookOpen className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm truncate">{course.title}</p>
                        {!course.is_published && (
                          <span className="text-xs bg-warning/10 text-warning px-2 py-0.5 rounded">Draft</span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                        <span>{course.students_count || 0} students</span>
                        <span>KES {((course.students_count || 0) * course.price).toLocaleString()}</span>
                        {course.rating && <span>⭐ {course.rating}</span>}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/courses/${course.id}`}>Manage</Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default InstructorDashboard;
