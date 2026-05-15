import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Star,
  Users,
  Clock,
  BookOpen,
  PlayCircle,
  CheckCircle,
  FileText,
  ChevronDown,
  ChevronRight,
  Lock,
  Globe,
  Target,
  Award,
  Zap,
  Tag,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import CourseReviews from "@/components/learning/CourseReviews";
import { PageLoading } from "@/components/ui/skeletons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { stripHtml, sanitizeHtml } from "@/lib/html";
import RelatedCourses from "@/components/courses/RelatedCourses";
import BackToTop from "@/components/courses/BackToTop";
import ShareCourse from "@/components/courses/ShareCourse";
import BookmarkButton from "@/components/courses/BookmarkButton";

interface Course {
  id: string;
  title: string;
  subtitle: string | null;
  short_description: string | null;
  description: string | null;
  category: string;
  price: number;
  level: string;
  language: string | null;
  rating: number | null;
  students_count: number | null;
  thumbnail_url: string | null;
  promo_video_url: string | null;
  instructor_id: string;
  learning_outcomes: string[] | null;
  requirements: string[] | null;
  target_audience: string[] | null;
  tags: string[] | null;
  profiles?: { full_name: string | null; avatar_url: string | null; bio: string | null };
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
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [enrolled, setEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchCourse = async () => {
      const { data: courseData, error: courseErr } = await supabase
        .from("courses")
        .select("*")
        .eq("id", id!)
        .maybeSingle();
      if (courseErr) console.error("Course fetch error:", courseErr);
      if (courseData) {
        let instructorProfile = null;
        if (courseData.instructor_id) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("full_name, avatar_url, bio")
            .eq("user_id", courseData.instructor_id)
            .maybeSingle();
          instructorProfile = prof;
        }
        setCourse({ ...(courseData as any), profiles: instructorProfile } as Course);
      }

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
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  const totalLessons = modules.reduce((sum, m) => sum + m.lessons.length, 0);
  const totalDurationMin = modules.reduce(
    (sum, m) => sum + m.lessons.reduce((s, l) => s + (l.duration_minutes || 0), 0),
    0
  );
  const totalDurationLabel = totalDurationMin >= 60
    ? `${Math.floor(totalDurationMin / 60)}h ${totalDurationMin % 60}m`
    : `${totalDurationMin}m`;

  const getIcon = (type: string) => {
    if (type === "file") return <FileText className="h-4 w-4 text-accent" />;
    if (type === "video") return <PlayCircle className="h-4 w-4 text-[hsl(var(--teal))]" />;
    return <BookOpen className="h-4 w-4 text-info" />;
  };

  if (loading) return <PageLoading />;

  if (!course) {
    return (
      <div className="container py-16 text-center">
        <p className="text-lg text-muted-foreground">Course not found</p>
        <Button className="mt-4" asChild>
          <Link to="/courses">Browse Courses</Link>
        </Button>
      </div>
    );
  }

  const originalPrice = course.price > 0 ? Math.round(course.price * 2) : 0;
  const instructorName = course.profiles?.full_name || "GrowPath Instructor";
  const instructorBio = course.profiles?.bio;
  const instructorAvatar = course.profiles?.avatar_url;
  const learningOutcomes = course.learning_outcomes || [];
  const requirements = course.requirements || [];
  const targetAudience = course.target_audience || [];
  const tags = course.tags || [];

  return (
    <div className="bg-background pb-16">
      {/* HERO — full-bleed thumbnail with title overlay (matches Figma reference) */}
      <div className="relative">
        <div className="relative h-[280px] w-full overflow-hidden bg-gradient-to-br from-slate-900 to-slate-700 sm:h-[360px] md:h-[440px]">
          {course.thumbnail_url ? (
            <img
              src={course.thumbnail_url}
              alt={course.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-white/40">
              <BookOpen className="h-24 w-24" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

          {/* Title block bottom-left */}
          <div className="absolute inset-x-0 bottom-0">
            <div className="container pb-8 lg:pr-[420px]">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge className="bg-[hsl(var(--teal))] text-white hover:bg-[hsl(var(--teal))]">
                  {course.category}
                </Badge>
                <Badge variant="outline" className="border-white/40 bg-white/10 text-white backdrop-blur">
                  {course.level}
                </Badge>
                {course.language && (
                  <Badge variant="outline" className="border-white/40 bg-white/10 text-white backdrop-blur">
                    <Globe className="mr-1 h-3 w-3" /> {course.language}
                  </Badge>
                )}
              </div>
              <div className="flex items-start justify-between gap-4">
                <h1 className="text-2xl font-bold leading-tight text-white drop-shadow-lg sm:text-3xl md:text-4xl">
                  {course.title}
                </h1>
                <div className="flex shrink-0 items-center gap-2">
                  <BookmarkButton courseId={course.id} />
                  <ShareCourse title={course.title} />
                </div>
              </div>
              {course.subtitle && (
                <p className="mt-2 max-w-2xl text-sm text-white/90 sm:text-base">{course.subtitle}</p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/90">
                {course.rating !== null && course.rating > 0 && (
                  <span className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {course.rating.toFixed(1)}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Users className="h-4 w-4" /> {(course.students_count || 0).toLocaleString()} students
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" /> {totalDurationLabel}
                </span>
                <span className="flex items-center gap-1">
                  <BookOpen className="h-4 w-4" /> {totalLessons} lessons
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="grid gap-8 pt-8 lg:grid-cols-3">
          {/* MAIN — Tabs */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="overview" className="w-full">
              <div className="mb-6">
                <TabsList className="grid w-full max-w-xl grid-cols-4 bg-muted/60">
                  <TabsTrigger value="overview" className="data-[state=active]:bg-[hsl(var(--teal))] data-[state=active]:text-white">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="curriculum" className="data-[state=active]:bg-[hsl(var(--teal))] data-[state=active]:text-white">
                    Curriculum
                  </TabsTrigger>
                  <TabsTrigger value="instructor" className="data-[state=active]:bg-[hsl(var(--teal))] data-[state=active]:text-white">
                    Instructor
                  </TabsTrigger>
                  <TabsTrigger value="reviews" className="data-[state=active]:bg-[hsl(var(--teal))] data-[state=active]:text-white">
                    Reviews
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* ─── OVERVIEW ─── */}
              <TabsContent value="overview" className="space-y-8 pt-2">
                {course.short_description && (
                  <p className="rounded-xl border bg-muted/40 p-5 text-sm italic leading-relaxed text-foreground/80">
                    {stripHtml(course.short_description)}
                  </p>
                )}

                {learningOutcomes.length > 0 && (
                  <section className="rounded-xl border bg-card p-6">
                    <div className="mb-4 flex items-center gap-2">
                      <Zap className="h-5 w-5 text-[hsl(var(--teal))]" />
                      <h2 className="text-lg font-bold">What you'll learn</h2>
                    </div>
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {learningOutcomes.map((o, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-foreground/85">
                          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--teal))]" />
                          <span>{o}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {course.description && (
                  <section>
                    <h2 className="mb-3 text-lg font-bold">About this course</h2>
                    <div
                      className="prose prose-sm max-w-none text-sm leading-relaxed text-foreground/85 dark:prose-invert"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(course.description) }}
                    />
                  </section>
                )}

                {requirements.length > 0 && (
                  <section className="rounded-xl border bg-card p-6">
                    <h2 className="mb-3 text-lg font-bold">Requirements</h2>
                    <ul className="space-y-2 text-sm text-foreground/85">
                      {requirements.map((r, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[hsl(var(--teal))]" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {targetAudience.length > 0 && (
                  <section className="rounded-xl border bg-card p-6">
                    <div className="mb-3 flex items-center gap-2">
                      <Target className="h-5 w-5 text-[hsl(var(--teal))]" />
                      <h2 className="text-lg font-bold">Who this course is for</h2>
                    </div>
                    <ul className="space-y-2 text-sm text-foreground/85">
                      {targetAudience.map((t, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--teal))]" />
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {tags.length > 0 && (
                  <section>
                    <div className="mb-3 flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-sm font-semibold text-muted-foreground">Topics</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((t) => (
                        <Badge key={t} variant="secondary" className="font-normal">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </section>
                )}
              </TabsContent>

              {/* ─── CURRICULUM ─── */}
              <TabsContent value="curriculum" className="pt-2">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold">
                    {modules.length} module{modules.length !== 1 ? "s" : ""} · {totalLessons} lesson
                    {totalLessons !== 1 ? "s" : ""}
                  </h2>
                  <span className="text-sm text-muted-foreground">{totalDurationLabel} total</span>
                </div>

                {modules.length === 0 ? (
                  <div className="rounded-xl border bg-muted/30 p-10 text-center text-sm text-muted-foreground">
                    No modules yet. The instructor is still building this course — check back soon!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {modules.map((mod, mi) => (
                      <div key={mod.id} className="overflow-hidden rounded-xl border">
                        <button
                          onClick={() => toggleModule(mod.id)}
                          className="flex w-full items-center justify-between bg-muted/40 p-4 text-left transition-colors hover:bg-muted"
                        >
                          <div className="flex items-center gap-3">
                            {expandedModules.has(mod.id) ? (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            )}
                            <span className="text-xs font-bold uppercase tracking-wider text-[hsl(var(--teal))]">
                              Module {mi + 1}
                            </span>
                            <span className="text-sm font-semibold">{mod.title}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{mod.lessons.length} lessons</span>
                        </button>
                        {expandedModules.has(mod.id) && (
                          <div className="divide-y">
                            {mod.lessons.map((lesson) => (
                              <div
                                key={lesson.id}
                                className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/30"
                              >
                                {enrolled ? (
                                  getIcon(lesson.lesson_type)
                                ) : (
                                  <Lock className="h-4 w-4 text-muted-foreground/60" />
                                )}
                                <span className={`flex-1 text-sm ${enrolled ? "" : "text-muted-foreground"}`}>
                                  {lesson.title}
                                </span>
                                {!enrolled && (
                                  <Badge variant="outline" className="text-[10px]">
                                    Locked
                                  </Badge>
                                )}
                                {lesson.duration_minutes ? (
                                  <span className="text-xs text-muted-foreground">
                                    {lesson.duration_minutes} min
                                  </span>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* ─── INSTRUCTOR ─── */}
              <TabsContent value="instructor" className="pt-2">
                <div className="rounded-xl border bg-card p-6">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-16 w-16 border">
                      <AvatarImage src={instructorAvatar || undefined} alt={instructorName} />
                      <AvatarFallback className="bg-[hsl(var(--teal))]/15 text-[hsl(var(--teal))] font-bold">
                        {instructorName.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold">{instructorName}</h3>
                      <p className="text-xs text-muted-foreground">Course Instructor</p>
                      {instructorBio ? (
                        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/80">
                          {instructorBio}
                        </p>
                      ) : (
                        <p className="mt-3 text-sm italic text-muted-foreground">
                          This instructor hasn't added a bio yet.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* ─── REVIEWS ─── */}
              <TabsContent value="reviews" className="pt-2">
                <CourseReviews courseId={id!} />
              </TabsContent>
            </Tabs>
          </div>

          {/* STICKY PURCHASE CARD — overlaps the hero on lg+, like the reference */}
          <aside className="lg:col-span-1 lg:-mt-48">
            <div className="sticky top-20 overflow-hidden rounded-2xl border bg-card shadow-xl ring-1 ring-black/5">
              {/* Preview image / video */}
              <div className="relative aspect-video w-full overflow-hidden bg-muted">
                {course.thumbnail_url ? (
                  <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                    <BookOpen className="h-12 w-12" />
                  </div>
                )}
                {course.promo_video_url && (
                  <a
                    href={course.promo_video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="absolute inset-0 flex items-center justify-center bg-black/30 transition-colors hover:bg-black/40"
                    aria-label="Play promo video"
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-[hsl(var(--teal))] shadow-xl">
                      <PlayCircle className="h-9 w-9" />
                    </span>
                  </a>
                )}
              </div>

              <div className="space-y-5 p-6">
                {/* Price */}
                <div>
                  {course.price === 0 ? (
                    <div className="text-3xl font-extrabold tracking-tight">Free</div>
                  ) : (
                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl font-extrabold tracking-tight">
                        KES {course.price.toLocaleString()}
                      </span>
                      <span className="text-base text-muted-foreground line-through">
                        KES {originalPrice.toLocaleString()}
                      </span>
                      <span className="rounded bg-[hsl(var(--teal))]/10 px-1.5 py-0.5 text-xs font-bold text-[hsl(var(--teal))]">
                        50% OFF
                      </span>
                    </div>
                  )}
                  {course.price > 0 && (
                    <p className="mt-1 text-xs font-semibold text-[hsl(var(--teal))]">
                      ⏰ 11 hours left at this price
                    </p>
                  )}
                </div>

                {/* CTA */}
                {enrolled ? (
                  <div className="space-y-2">
                    <Button
                      className="h-12 w-full bg-[hsl(var(--teal))] text-base font-semibold text-white hover:bg-[hsl(var(--teal))]/90"
                      asChild
                    >
                      <Link to={`/course/${course.id}/learn`}>
                        <PlayCircle className="mr-2 h-5 w-5" /> Continue Learning
                      </Link>
                    </Button>
                    <p className="flex items-center justify-center gap-1 text-xs font-medium text-success">
                      <CheckCircle className="h-3 w-3" /> You're enrolled
                    </p>
                  </div>
                ) : course.price === 0 ? (
                  <Button
                    className="h-12 w-full bg-[hsl(var(--teal))] text-base font-semibold text-white hover:bg-[hsl(var(--teal))]/90"
                    onClick={handleEnroll}
                    disabled={enrolling}
                  >
                    {enrolling ? "Enrolling..." : "Enroll Now — Free"}
                  </Button>
                ) : (
                  <Button
                    className="h-12 w-full bg-[hsl(var(--teal))] text-base font-semibold text-white hover:bg-[hsl(var(--teal))]/90"
                    onClick={() => navigate(`/checkout/${course.id}`)}
                  >
                    Buy Now
                  </Button>
                )}

                {/* Course meta */}
                <div className="space-y-3 border-t pt-4 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    This course includes
                  </p>
                  <div className="flex items-center justify-between text-foreground/80">
                    <span className="flex items-center gap-2">
                      <PlayCircle className="h-4 w-4 text-muted-foreground" /> Video lessons
                    </span>
                    <span className="font-semibold">{totalLessons}</span>
                  </div>
                  <div className="flex items-center justify-between text-foreground/80">
                    <span className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" /> Total duration
                    </span>
                    <span className="font-semibold">{totalDurationLabel}</span>
                  </div>
                  <div className="flex items-center justify-between text-foreground/80">
                    <span className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-muted-foreground" /> Modules
                    </span>
                    <span className="font-semibold">{modules.length}</span>
                  </div>
                  <div className="flex items-center justify-between text-foreground/80">
                    <span className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-muted-foreground" /> Language
                    </span>
                    <span className="font-semibold">{course.language || "English"}</span>
                  </div>
                  <div className="flex items-center justify-between text-foreground/80">
                    <span className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-muted-foreground" /> Certificate
                    </span>
                    <span className="font-semibold text-success">Yes</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <RelatedCourses currentId={course.id} category={course.category} />
      <BackToTop />
    </div>
  );
};

export default CourseDetail;
