import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Award, Clock, TrendingUp, Play, User, Search } from "lucide-react";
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
    level: string;
  };
}

interface LessonProgressRow {
  enrollment_id: string;
  completed: boolean;
}

const StudentDashboard = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [enrollments, setEnrollments] = useState<EnrolledCourse[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, { completed: number; total: number }>>({});
  const [loading, setLoading] = useState(true);

  const activeTab = searchParams.get("tab") || "learning";

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      // Fetch enrollments
      const { data: enrollData } = await supabase
        .from("enrollments")
        .select("id, course_id, enrolled_at, completed_at, courses(id, title, category, thumbnail_url, level)")
        .eq("user_id", user.id)
        .order("enrolled_at", { ascending: false });

      const enrollments = (enrollData || []) as unknown as EnrolledCourse[];
      setEnrollments(enrollments);

      // Fetch lesson progress for all enrollments
      if (enrollments.length > 0) {
        const enrollmentIds = enrollments.map((e) => e.id);
        const { data: progressData } = await supabase
          .from("lesson_progress")
          .select("enrollment_id, completed")
          .in("enrollment_id", enrollmentIds);

        // Also get total lessons per course
        const courseIds = [...new Set(enrollments.map((e) => e.course_id))];
        const { data: modulesData } = await supabase
          .from("modules")
          .select("id, course_id, lessons(id)")
          .in("course_id", courseIds);

        // Build total lessons per course
        const totalLessonsPerCourse: Record<string, number> = {};
        (modulesData || []).forEach((m: any) => {
          totalLessonsPerCourse[m.course_id] = (totalLessonsPerCourse[m.course_id] || 0) + (m.lessons?.length || 0);
        });

        // Build progress per enrollment
        const pMap: Record<string, { completed: number; total: number }> = {};
        enrollments.forEach((e) => {
          const completedLessons = (progressData || []).filter(
            (p: LessonProgressRow) => p.enrollment_id === e.id && p.completed
          ).length;
          pMap[e.id] = {
            completed: completedLessons,
            total: totalLessonsPerCourse[e.course_id] || 0,
          };
        });
        setProgressMap(pMap);
      }

      setLoading(false);
    };
    fetchData();
  }, [user]);

  const completedCount = enrollments.filter((e) => e.completed_at).length;
  const inProgressCount = enrollments.filter((e) => !e.completed_at).length;

  const getProgressPercent = (enrollmentId: string) => {
    const p = progressMap[enrollmentId];
    if (!p || p.total === 0) return 0;
    return Math.round((p.completed / p.total) * 100);
  };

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
    <div className="py-6 md:py-10">
      <div className="container">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold md:text-3xl">Welcome back! 👋</h1>
          <p className="mt-1 text-sm text-muted-foreground">Continue where you left off</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 mb-6">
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

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setSearchParams({ tab: v })}>
          <TabsList className="mb-6 w-full justify-start overflow-x-auto">
            <TabsTrigger value="learning" className="gap-1.5">
              <BookOpen className="h-4 w-4" /> My Learning
            </TabsTrigger>
            <TabsTrigger value="browse" className="gap-1.5">
              <Search className="h-4 w-4" /> Browse Courses
            </TabsTrigger>
            <TabsTrigger value="certificates" className="gap-1.5">
              <Award className="h-4 w-4" /> Certificates
            </TabsTrigger>
            <TabsTrigger value="profile" className="gap-1.5">
              <User className="h-4 w-4" /> Profile
            </TabsTrigger>
          </TabsList>

          {/* My Learning */}
          <TabsContent value="learning">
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
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {enrollments.map((enrollment) => {
                  const progress = getProgressPercent(enrollment.id);
                  return (
                    <Card key={enrollment.id} className="overflow-hidden group hover:shadow-lg transition-shadow">
                      {/* Thumbnail */}
                      <div className="relative aspect-video bg-muted flex items-center justify-center overflow-hidden">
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
                        {enrollment.completed_at && (
                          <div className="absolute top-2 right-2 bg-success text-success-foreground text-[10px] font-bold uppercase px-2 py-0.5 rounded">
                            Completed
                          </div>
                        )}
                      </div>

                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground bg-muted px-2 py-0.5 rounded">
                            {enrollment.courses.category}
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {enrollment.courses.level}
                          </span>
                        </div>

                        <h3 className="font-semibold text-sm line-clamp-2 mb-3 min-h-[2.5rem]">
                          {enrollment.courses.title}
                        </h3>

                        {/* Progress */}
                        <div className="mb-3">
                          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                            <span>{progress}% complete</span>
                            <span>
                              {progressMap[enrollment.id]?.completed || 0}/{progressMap[enrollment.id]?.total || 0} lessons
                            </span>
                          </div>
                          <Progress value={progress} className="h-2" />
                        </div>

                        {/* Action button */}
                        <Button size="sm" className="w-full gap-1.5" asChild>
                          <Link to={`/course/${enrollment.course_id}/learn`}>
                            <Play className="h-3.5 w-3.5" />
                            {enrollment.completed_at ? "Review Course" : progress > 0 ? "Continue Learning" : "Start Learning"}
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Browse Courses */}
          <TabsContent value="browse">
            <div className="rounded-lg border p-8 text-center">
              <Search className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
              <p className="font-medium">Explore our course catalog</p>
              <p className="text-sm text-muted-foreground mt-1">Find new skills to learn and advance your career</p>
              <Button className="mt-4" asChild>
                <Link to="/courses">Browse All Courses</Link>
              </Button>
            </div>
          </TabsContent>

          {/* Certificates */}
          <TabsContent value="certificates">
            {completedCount === 0 ? (
              <div className="rounded-lg border p-8 text-center">
                <Award className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                <p className="font-medium">No certificates yet</p>
                <p className="text-sm text-muted-foreground mt-1">Complete a course to earn your first certificate</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {enrollments
                  .filter((e) => e.completed_at)
                  .map((enrollment) => (
                    <Card key={enrollment.id}>
                      <CardContent className="p-5 text-center">
                        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
                          <Award className="h-8 w-8 text-success" />
                        </div>
                        <h3 className="font-semibold text-sm mb-1">{enrollment.courses.title}</h3>
                        <p className="text-xs text-muted-foreground">
                          Completed on {new Date(enrollment.completed_at!).toLocaleDateString()}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            )}
          </TabsContent>

          {/* Profile */}
          <TabsContent value="profile">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold">{user?.email}</p>
                    <p className="text-sm text-muted-foreground">Student</p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-muted p-4 text-center">
                    <p className="text-2xl font-bold">{enrollments.length}</p>
                    <p className="text-xs text-muted-foreground">Courses Enrolled</p>
                  </div>
                  <div className="rounded-lg bg-muted p-4 text-center">
                    <p className="text-2xl font-bold">{completedCount}</p>
                    <p className="text-xs text-muted-foreground">Completed</p>
                  </div>
                  <div className="rounded-lg bg-muted p-4 text-center">
                    <p className="text-2xl font-bold">{inProgressCount}</p>
                    <p className="text-xs text-muted-foreground">In Progress</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default StudentDashboard;
