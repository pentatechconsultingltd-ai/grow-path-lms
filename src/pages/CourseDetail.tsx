import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Users, Clock, BookOpen, PlayCircle, CheckCircle, FileText, ChevronDown, ChevronRight, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import CourseReviews from "@/components/learning/CourseReviews";

interface Course {
  id: string;
  title: string;
  description: string | null;
  category: string;
  price: number;
  level: string;
  rating: number | null;
  students_count: number | null;
  thumbnail_url: string | null;
  instructor_id: string;
  profiles?: { full_name: string | null };
}

interface Module {
  id: string;
  title: string;
  position: number;
  lessons: Lesson[];
}

interface Lesson {
  id: string;
  title: string;
  lesson_type: string;
  duration_minutes: number | null;
  position: number;
}

const CourseDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [enrolled, setEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchCourse = async () => {
      const { data: courseData } = await supabase
        .from("courses")
        .select("*, profiles!courses_instructor_id_fkey(full_name)")
        .eq("id", id!)
        .single();
      if (courseData) setCourse(courseData as unknown as Course);

      const { data: modulesData } = await supabase
        .from("modules")
        .select("id, title, position, lessons(id, title, lesson_type, duration_minutes, position)")
        .eq("course_id", id!)
        .order("position");
      if (modulesData) {
        setModules(
          (modulesData as unknown as Module[]).map((m) => ({
            ...m,
            lessons: m.lessons?.sort((a, b) => a.position - b.position) || [],
          }))
        );
        if (modulesData.length > 0) setExpandedModules(new Set([modulesData[0].id]));
      }

      if (user) {
        const { data: enrollmentData } = await supabase
          .from("enrollments")
          .select("id")
          .eq("user_id", user.id)
          .eq("course_id", id!)
          .maybeSingle();
        if (enrollmentData) setEnrolled(true);
      }

      setLoading(false);
    };
    fetchCourse();
  }, [id, user]);

  const handleEnroll = async () => {
    if (!user) {
      toast({ title: "Please log in", description: "You need to be logged in to enroll.", variant: "destructive" });
      return;
    }
    setEnrolling(true);
    const { error } = await supabase.from("enrollments").insert({ user_id: user.id, course_id: id! });
    setEnrolling(false);
    if (error) {
      toast({ title: "Enrollment failed", description: error.message, variant: "destructive" });
    } else {
      setEnrolled(true);
      toast({ title: "Enrolled!", description: "You're now enrolled in this course." });
    }
  };

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      next.has(moduleId) ? next.delete(moduleId) : next.add(moduleId);
      return next;
    });
  };

  const totalLessons = modules.reduce((sum, m) => sum + m.lessons.length, 0);
  const totalDuration = modules.reduce((sum, m) => sum + m.lessons.reduce((s, l) => s + (l.duration_minutes || 0), 0), 0);

  const getIcon = (type: string) => {
    if (type === "file") return <FileText className="h-4 w-4 text-accent" />;
    if (type === "video") return <PlayCircle className="h-4 w-4 text-primary" />;
    return <BookOpen className="h-4 w-4 text-info" />;
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="container py-16 text-center">
        <p className="text-lg text-muted-foreground">Course not found</p>
        <Button className="mt-4" asChild><Link to="/courses">Browse Courses</Link></Button>
      </div>
    );
  }

  return (
    <div>
      <div className="gradient-hero py-10 md:py-14">
        <div className="container">
          <div className="flex items-center gap-2 mb-4">
            <Badge variant="secondary">{course.category}</Badge>
            <Badge variant="outline" className="border-primary-foreground/30 text-primary-foreground">{course.level}</Badge>
          </div>
          <h1 className="text-2xl font-bold text-primary-foreground md:text-4xl max-w-2xl">{course.title}</h1>
          <p className="mt-3 text-sm text-primary-foreground/80 max-w-xl">{course.description}</p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-primary-foreground/70">
            {course.rating !== null && course.rating > 0 && (
              <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-warning text-warning" /> {course.rating}</span>
            )}
            <span className="flex items-center gap-1"><Users className="h-4 w-4" /> {(course.students_count || 0).toLocaleString()} students</span>
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {totalDuration} min</span>
            {course.profiles?.full_name && <span>by {course.profiles.full_name}</span>}
          </div>
        </div>
      </div>

      <div className="container py-8 md:py-12">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-8">
            <div>
              <h2 className="text-lg font-semibold mb-4">
                Course Content — {modules.length} module{modules.length !== 1 ? "s" : ""}, {totalLessons} lesson{totalLessons !== 1 ? "s" : ""}
              </h2>

              {modules.length === 0 ? (
                <div className="rounded-lg border p-8 text-center text-muted-foreground">
                  <p>No modules yet. Content coming soon!</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {modules.map((mod, mi) => (
                    <div key={mod.id} className="rounded-lg border overflow-hidden">
                      <button onClick={() => toggleModule(mod.id)} className="flex w-full items-center justify-between bg-muted/50 p-4 text-left hover:bg-muted transition-colors">
                        <div className="flex items-center gap-2">
                          {expandedModules.has(mod.id) ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                          <span className="font-medium text-sm">{mod.title}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{mod.lessons.length} lessons</span>
                      </button>
                      {expandedModules.has(mod.id) && (
                        <div className="divide-y">
                          {mod.lessons.map((lesson, li) => {
                            // First lesson of first module is preview
                            const isPreview = mi === 0 && li === 0;
                            return (
                              <div key={lesson.id} className="flex items-center gap-3 p-4 hover:bg-muted/30 transition-colors">
                                {!enrolled && !isPreview ? (
                                  <Lock className="h-4 w-4 text-muted-foreground/50" />
                                ) : (
                                  getIcon(lesson.lesson_type)
                                )}
                                <span className="flex-1 text-sm">{lesson.title}</span>
                                {isPreview && !enrolled && (
                                  <Badge variant="outline" className="text-[10px]">Preview</Badge>
                                )}
                                {lesson.duration_minutes && (
                                  <span className="text-xs text-muted-foreground">{lesson.duration_minutes} min</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reviews section */}
            <CourseReviews courseId={id!} />
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-20 rounded-lg border bg-card p-6 space-y-4">
              <div className="text-3xl font-bold">
                {course.price === 0 ? "Free" : `KES ${course.price.toLocaleString()}`}
              </div>
              {enrolled ? (
                <div className="space-y-2">
                  <Button className="w-full" size="lg" asChild>
                    <Link to={`/course/${course.id}/learn`}>
                      <PlayCircle className="h-4 w-4 mr-1" /> Start Learning
                    </Link>
                  </Button>
                  <p className="text-xs text-center text-success font-medium flex items-center justify-center gap-1">
                    <CheckCircle className="h-3 w-3" /> Enrolled
                  </p>
                </div>
              ) : course.price === 0 ? (
                <Button className="w-full" size="lg" onClick={handleEnroll} disabled={enrolling}>
                  {enrolling ? "Enrolling..." : "Enroll Now — Free"}
                </Button>
              ) : (
                <Button className="w-full" size="lg" onClick={() => navigate(`/checkout/${course.id}`)}>
                  Buy Now — KES {course.price.toLocaleString()}
                </Button>
              )}
              <div className="space-y-3 border-t pt-4 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Modules</span><span className="font-medium">{modules.length}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Lessons</span><span className="font-medium">{totalLessons}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Duration</span><span className="font-medium">{totalDuration} min</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Level</span><span className="font-medium">{course.level}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Certificate</span><span className="font-medium text-success">Yes</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseDetail;
