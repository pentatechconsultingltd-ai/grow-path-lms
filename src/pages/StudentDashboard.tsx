import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { BookOpen, Award, Clock, TrendingUp } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface EnrolledCourse {
  id: string;
  course_id: string;
  enrolled_at: string;
  completed_at: string | null;
  courses: {
    id: string;
    title: string;
    category: string;
    thumbnail_url: string | null;
  };
}

const StudentDashboard = () => {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data } = await supabase
        .from("enrollments")
        .select("id, course_id, enrolled_at, completed_at, courses(id, title, category, thumbnail_url)")
        .eq("user_id", user.id)
        .order("enrolled_at", { ascending: false });
      if (data) setEnrollments(data as unknown as EnrolledCourse[]);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const completedCount = enrollments.filter((e) => e.completed_at).length;
  const inProgressCount = enrollments.filter((e) => !e.completed_at).length;

  const stats = [
    { icon: BookOpen, label: "Enrolled", value: String(enrollments.length), color: "text-primary" },
    { icon: TrendingUp, label: "In Progress", value: String(inProgressCount), color: "text-info" },
    { icon: Award, label: "Completed", value: String(completedCount), color: "text-success" },
    { icon: Clock, label: "Hours Learned", value: "—", color: "text-accent" },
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
        <div className="mb-8">
          <h1 className="text-2xl font-bold md:text-3xl">Welcome back! 👋</h1>
          <p className="mt-1 text-sm text-muted-foreground">Continue where you left off</p>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 mb-8">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <h2 className="text-lg font-semibold mb-4">My Courses</h2>
        {enrollments.length === 0 ? (
          <div className="rounded-lg border p-8 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
            <p className="font-medium">No courses yet</p>
            <p className="text-sm text-muted-foreground mt-1">Browse our catalog to find your first course</p>
            <Button className="mt-4" asChild>
              <Link to="/courses">Browse Courses</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {enrollments.map((enrollment) => (
              <Card key={enrollment.id}>
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg gradient-hero">
                    <BookOpen className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{enrollment.courses.title}</p>
                    <p className="text-xs text-muted-foreground">{enrollment.courses.category}</p>
                    {enrollment.completed_at ? (
                      <p className="text-xs text-success font-medium mt-1">✓ Completed</p>
                    ) : (
                      <Progress value={20} className="h-1.5 mt-2" />
                    )}
                  </div>
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/courses/${enrollment.course_id}`}>
                      {enrollment.completed_at ? "Review" : "Resume"}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
