import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import StudentSidebar from "@/components/student/StudentSidebar";
import { User } from "lucide-react";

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
    level: string;
  };
}

const StudentCourses = () => {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"active" | "completed">("active");

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data } = await supabase
        .from("enrollments")
        .select("id, course_id, enrolled_at, completed_at, courses(id, title, category, thumbnail_url, level)")
        .eq("user_id", user.id)
        .order("enrolled_at", { ascending: false });
      setEnrollments((data || []) as unknown as EnrolledCourse[]);
      setLoading(false);
    };
    fetch();
  }, [user]);

  const active = enrollments.filter((e) => !e.completed_at);
  const completed = enrollments.filter((e) => e.completed_at);
  const displayed = tab === "active" ? active : completed;

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      <StudentSidebar />

      <div className="flex-1 overflow-y-auto">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between bg-background/80 backdrop-blur-sm border-b border-border px-6 py-4 lg:px-8">
          <h1 className="text-xl font-semibold text-foreground md:text-2xl">Courses</h1>
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card">
            <User className="h-4 w-4 text-muted-foreground" />
          </div>
        </header>

        <div className="px-6 py-6 lg:px-8">
          {/* Tabs */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setTab("active")}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
                  tab === "active"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Active ({active.length})
              </button>
              <button
                onClick={() => setTab("completed")}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
                  tab === "completed"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Completed ({completed.length})
              </button>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/courses" className="flex items-center gap-2">
                <ArrowRight className="h-4 w-4" />
                Browse All Courses
              </Link>
            </Button>
          </div>

          {/* Course Grid */}
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : displayed.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="font-semibold text-foreground text-lg">
                {tab === "active" ? "No active courses" : "No completed courses"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {tab === "active"
                  ? "Browse our catalog to enroll in your first course"
                  : "Complete a course to see it here"}
              </p>
              {tab === "active" && (
                <Button className="mt-4" asChild>
                  <Link to="/courses">Browse Courses</Link>
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {displayed.map((enrollment) => (
                <Link
                  key={enrollment.id}
                  to={`/course/${enrollment.course_id}/learn`}
                  className="group"
                >
                  <Card className="overflow-hidden border border-border hover:shadow-lg transition-all hover:border-primary/30 h-full">
                    {/* Thumbnail */}
                    <div className="relative aspect-[16/10] bg-muted overflow-hidden">
                      {enrollment.courses.thumbnail_url ? (
                        <img
                          src={enrollment.courses.thumbnail_url}
                          alt={enrollment.courses.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      ) : (
                        <div className="gradient-hero w-full h-full flex items-center justify-center">
                          <BookOpen className="h-10 w-10 text-primary-foreground/50" />
                        </div>
                      )}
                    </div>

                    <div className="p-4 space-y-1.5">
                      <h3 className="font-semibold text-sm line-clamp-2 text-foreground group-hover:text-primary transition-colors">
                        {enrollment.courses.title}
                      </h3>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">
                        {enrollment.courses.category}
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentCourses;
