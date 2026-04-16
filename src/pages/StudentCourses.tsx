import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  BookOpen, Search, Play, CheckCircle2, ShoppingCart, Sparkles, User, Building2, Eye, Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import StudentSidebar from "@/components/student/StudentSidebar";

interface CourseRow {
  id: string;
  title: string;
  category: string;
  thumbnail_url: string | null;
  level: string;
  price: number;
  description: string | null;
  rating: number | null;
  students_count: number | null;
}

interface EnrollmentRow {
  id: string;
  course_id: string;
  enrolled_at: string;
  completed_at: string | null;
}

interface LessonProgressRow {
  enrollment_id: string;
  completed: boolean;
}

type TabType = "all" | "my" | "free" | "paid" | "institution";

type SortType = "newest" | "popular" | "price-low" | "price-high";

const StudentCourses = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, { completed: number; total: number }>>({});
  const [institutionCourseIds, setInstitutionCourseIds] = useState<Set<string>>(new Set());
  const [institutionName, setInstitutionName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabType>("all");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortType>("newest");
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const fetchAll = async () => {
      // Fetch all published courses
      const { data: coursesData } = await supabase
        .from("courses")
        .select("id, title, category, thumbnail_url, level, price, description, rating, students_count")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      setCourses(coursesData || []);

      // Fetch enrollments
      const { data: enrollData } = await supabase
        .from("enrollments")
        .select("id, course_id, enrolled_at, completed_at")
        .eq("user_id", user.id);
      const enrolls = enrollData || [];
      setEnrollments(enrolls);

      // Fetch institution membership & courses
      const { data: memberData } = await supabase
        .from("institution_members")
        .select("institution_id, institutions(name)")
        .eq("user_id", user.id);

      if (memberData && memberData.length > 0) {
        const instIds = memberData.map((m: any) => m.institution_id);
        setInstitutionName((memberData[0] as any).institutions?.name || null);

        const { data: instCourses } = await supabase
          .from("institution_courses")
          .select("course_id")
          .in("institution_id", instIds);

        if (instCourses) {
          setInstitutionCourseIds(new Set(instCourses.map((ic: any) => ic.course_id)));
        }
      }

      // Fetch progress
      if (enrolls.length > 0) {
        const enrollmentIds = enrolls.map((e) => e.id);
        const courseIds = [...new Set(enrolls.map((e) => e.course_id))];

        const [{ data: progressData }, { data: modulesData }] = await Promise.all([
          supabase
            .from("lesson_progress")
            .select("enrollment_id, completed")
            .in("enrollment_id", enrollmentIds),
          supabase
            .from("modules")
            .select("id, course_id, lessons(id)")
            .in("course_id", courseIds),
        ]);

        const totalPerCourse: Record<string, number> = {};
        (modulesData || []).forEach((m: any) => {
          totalPerCourse[m.course_id] = (totalPerCourse[m.course_id] || 0) + (m.lessons?.length || 0);
        });

        const pMap: Record<string, { completed: number; total: number }> = {};
        enrolls.forEach((e) => {
          const done = (progressData || []).filter(
            (p: LessonProgressRow) => p.enrollment_id === e.id && p.completed
          ).length;
          pMap[e.id] = { completed: done, total: totalPerCourse[e.course_id] || 0 };
        });
        setProgressMap(pMap);
      }

      setLoading(false);
    };
    fetchAll();
  }, [user]);

  const enrolledCourseIds = useMemo(
    () => new Set(enrollments.map((e) => e.course_id)),
    [enrollments]
  );

  const enrollmentByCourse = useMemo(() => {
    const map: Record<string, EnrollmentRow> = {};
    enrollments.forEach((e) => { map[e.course_id] = e; });
    return map;
  }, [enrollments]);

  const categories = useMemo(
    () => [...new Set(courses.map((c) => c.category))].sort(),
    [courses]
  );

  const filtered = useMemo(() => {
    const result = courses.filter((c) => {
      const matchSearch =
        !search ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.category.toLowerCase().includes(search.toLowerCase());
      const matchCat = categoryFilter === "all" || c.category === categoryFilter;
      const isEnrolled = enrolledCourseIds.has(c.id);
      const isInstitution = institutionCourseIds.has(c.id);

      let matchTab = true;
      if (tab === "my") matchTab = isEnrolled;
      else if (tab === "free") matchTab = c.price === 0 && !isEnrolled;
      else if (tab === "paid") matchTab = c.price > 0 && !isEnrolled && !isInstitution;
      else if (tab === "institution") matchTab = isInstitution;

      return matchSearch && matchCat && matchTab;
    });

    result.sort((a, b) => {
      if (sortBy === "popular") return (b.students_count || 0) - (a.students_count || 0);
      if (sortBy === "price-low") return a.price - b.price;
      if (sortBy === "price-high") return b.price - a.price;
      return 0; // newest is default order from DB
    });

    return result;
  }, [courses, search, categoryFilter, tab, sortBy, enrolledCourseIds, institutionCourseIds]);

  const handleEnroll = async (courseId: string) => {
    if (!user) return;
    setEnrollingId(courseId);
    const { data, error } = await supabase
      .from("enrollments")
      .insert({ user_id: user.id, course_id: courseId })
      .select("id, course_id, enrolled_at, completed_at")
      .single();
    setEnrollingId(null);
    if (error) {
      toast({ title: "Enrollment failed", description: error.message, variant: "destructive" });
    } else if (data) {
      setEnrollments((prev) => [...prev, data as EnrollmentRow]);
      toast({ title: "Enrolled!", description: "You can now start learning." });
    }
  };

  const handleBuy = (courseId: string) => {
    navigate(`/checkout/${courseId}`);
  };

  const getProgressPercent = (courseId: string) => {
    const enrollment = enrollmentByCourse[courseId];
    if (!enrollment) return 0;
    const p = progressMap[enrollment.id];
    if (!p || p.total === 0) return 0;
    return Math.round((p.completed / p.total) * 100);
  };

  const getAccessType = (course: CourseRow): "enrolled" | "institution" | "free" | "paid" => {
    if (enrolledCourseIds.has(course.id)) return "enrolled";
    if (institutionCourseIds.has(course.id)) return "institution";
    if (course.price === 0) return "free";
    return "paid";
  };

  const tabs: { key: TabType; label: string }[] = [
    { key: "all", label: "All Courses" },
    { key: "my", label: "My Courses" },
    { key: "free", label: "Free" },
    { key: "paid", label: "Paid" },
    ...(institutionCourseIds.size > 0 ? [{ key: "institution" as TabType, label: "Institution" }] : []),
  ];

  const myCount = courses.filter((c) => enrolledCourseIds.has(c.id)).length;
  const freeCount = courses.filter((c) => c.price === 0 && !enrolledCourseIds.has(c.id)).length;
  const paidCount = courses.filter((c) => c.price > 0 && !enrolledCourseIds.has(c.id) && !institutionCourseIds.has(c.id)).length;
  const instCount = courses.filter((c) => institutionCourseIds.has(c.id)).length;
  const countMap: Record<TabType, number> = {
    all: courses.length,
    my: myCount,
    free: freeCount,
    paid: paidCount,
    institution: instCount,
  };

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      <StudentSidebar />

      <div className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-30 flex items-center justify-between bg-background/80 backdrop-blur-sm border-b border-border px-6 py-4 lg:px-8">
          <div>
            <h1 className="text-xl font-semibold text-foreground md:text-2xl">Courses</h1>
            {institutionName && (
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                <Building2 className="h-3 w-3" /> {institutionName}
              </p>
            )}
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card">
            <User className="h-4 w-4 text-muted-foreground" />
          </div>
        </header>

        <div className="px-6 py-6 lg:px-8 space-y-6">
          {/* Tabs */}
          <div className="flex items-center gap-1 flex-wrap">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  tab === t.key
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {t.label} ({countMap[t.key]})
              </button>
            ))}
          </div>

          {/* Search & Filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search courses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortType)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="newest">Newest</option>
              <option value="popular">Most Popular</option>
              <option value="price-low">Price: Low → High</option>
              <option value="price-high">Price: High → Low</option>
            </select>
          </div>

          {/* Course Grid */}
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="font-semibold text-foreground text-lg">No courses found</p>
              <p className="text-sm text-muted-foreground mt-1">Try adjusting your filters or search</p>
            </div>
          ) : (
            <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((course) => {
                const accessType = getAccessType(course);
                const enrollment = enrollmentByCourse[course.id];
                const progress = getProgressPercent(course.id);

                return (
                  <Card
                    key={course.id}
                    className="overflow-hidden border border-border hover:shadow-lg transition-all hover:border-primary/30 h-full flex flex-col group"
                  >
                    <Link to={`/courses/${course.id}`} className="block">
                      <div className="relative aspect-[16/10] bg-muted overflow-hidden">
                        {course.thumbnail_url ? (
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                          />
                        ) : (
                          <div className="gradient-hero w-full h-full flex items-center justify-center">
                            <BookOpen className="h-10 w-10 text-primary-foreground/50" />
                          </div>
                        )}
                        <div className="absolute top-2 left-2">
                          {accessType === "enrolled" ? (
                            <Badge className="bg-success text-success-foreground text-[10px] font-bold">
                              <CheckCircle2 className="h-3 w-3 mr-1" /> Enrolled
                            </Badge>
                          ) : accessType === "institution" ? (
                            <Badge className="bg-info text-info-foreground text-[10px] font-bold">
                              <Building2 className="h-3 w-3 mr-1" /> Institution Access
                            </Badge>
                          ) : accessType === "free" ? (
                            <Badge className="bg-primary text-primary-foreground text-[10px] font-bold">
                              <Sparkles className="h-3 w-3 mr-1" /> Free
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px] font-bold">
                              <ShoppingCart className="h-3 w-3 mr-1" /> KES {course.price.toLocaleString()}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </Link>

                    <div className="p-4 flex-1 flex flex-col">
                      <Link to={`/courses/${course.id}`}>
                        <h3 className="font-semibold text-sm line-clamp-2 text-foreground group-hover:text-primary transition-colors mb-1">
                          {course.title}
                        </h3>
                      </Link>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">
                        {course.category} · {course.level}
                      </p>

                      {accessType === "enrolled" && (
                        <div className="mb-3">
                          <Progress value={progress} className="h-1.5 mb-1" />
                          <p className="text-[10px] text-muted-foreground">
                            {progress}% complete
                            {progressMap[enrollment?.id] &&
                              ` · ${progressMap[enrollment.id].completed}/${progressMap[enrollment.id].total} lessons`}
                          </p>
                        </div>
                      )}

                      {accessType === "institution" && (
                        <p className="text-[11px] text-info mb-3 flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          Provided by {institutionName || "your institution"}
                        </p>
                      )}

                      <div className="mt-auto pt-2">
                        {accessType === "enrolled" ? (
                          <Button size="sm" className="w-full" asChild>
                            <Link to={`/course/${course.id}/learn`}>
                              <Play className="h-3.5 w-3.5 mr-1" /> Continue Learning
                            </Link>
                          </Button>
                        ) : accessType === "institution" ? (
                          <Button
                            size="sm"
                            className="w-full"
                            onClick={() => handleEnroll(course.id)}
                            disabled={enrollingId === course.id}
                          >
                            {enrollingId === course.id ? "Enrolling..." : "Start Course"}
                          </Button>
                        ) : accessType === "free" ? (
                          <Button
                            size="sm"
                            className="w-full"
                            onClick={() => handleEnroll(course.id)}
                            disabled={enrollingId === course.id}
                          >
                            {enrollingId === course.id ? "Enrolling..." : "Enroll Now"}
                          </Button>
                        ) : (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              asChild
                            >
                              <Link to={`/courses/${course.id}`}>
                                <Eye className="h-3.5 w-3.5 mr-1" /> Preview
                              </Link>
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1"
                              onClick={() => handleBuy(course.id)}
                            >
                              <ShoppingCart className="h-3.5 w-3.5 mr-1" /> Buy
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentCourses;
