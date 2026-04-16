import { useEffect, useState, useCallback } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  PlayCircle, FileText, BookOpen, CheckCircle, ChevronLeft,
  ChevronDown, ChevronRight, Menu, X, SkipForward
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface Lesson {
  id: string;
  title: string;
  lesson_type: string;
  duration_minutes: number | null;
  position: number;
  video_url: string | null;
  content: string | null;
  file_url: string | null;
  module_id: string;
}

interface Module {
  id: string;
  title: string;
  position: number;
  lessons: Lesson[];
}

interface Enrollment {
  id: string;
  course_id: string;
  completed_at: string | null;
}

const CourseLearning = () => {
  const { courseId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [courseTitle, setCourseTitle] = useState("");
  const [modules, setModules] = useState<Module[]>([]);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [notEnrolled, setNotEnrolled] = useState(false);

  // Flatten all lessons in order
  const allLessons = modules.flatMap((m) => m.lessons);
  const currentIndex = allLessons.findIndex((l) => l.id === currentLesson?.id);
  const totalLessons = allLessons.length;
  const completedCount = completedLessons.size;
  const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  useEffect(() => {
    if (!user || !courseId) return;

    const fetchData = async () => {
      // Check enrollment
      const { data: enrollData } = await supabase
        .from("enrollments")
        .select("id, course_id, completed_at")
        .eq("user_id", user.id)
        .eq("course_id", courseId)
        .maybeSingle();

      if (!enrollData) {
        setNotEnrolled(true);
        setLoading(false);
        return;
      }
      setEnrollment(enrollData);

      // Fetch course title
      const { data: courseData } = await supabase
        .from("courses")
        .select("title")
        .eq("id", courseId)
        .single();
      if (courseData) setCourseTitle(courseData.title);

      // Fetch modules + lessons
      const { data: modulesData } = await supabase
        .from("modules")
        .select("id, title, position, lessons(id, title, lesson_type, duration_minutes, position, video_url, content, file_url, module_id)")
        .eq("course_id", courseId)
        .order("position");

      if (modulesData) {
        const sorted = (modulesData as unknown as Module[]).map((m) => ({
          ...m,
          lessons: m.lessons?.sort((a, b) => a.position - b.position) || [],
        }));
        setModules(sorted);

        // Expand all modules
        setExpandedModules(new Set(sorted.map((m) => m.id)));

        // Set first lesson as current
        const firstLesson = sorted[0]?.lessons[0];
        if (firstLesson) setCurrentLesson(firstLesson);
      }

      // Fetch lesson progress
      const { data: progressData } = await supabase
        .from("lesson_progress")
        .select("lesson_id, completed")
        .eq("enrollment_id", enrollData.id)
        .eq("completed", true);

      if (progressData) {
        setCompletedLessons(new Set(progressData.map((p: any) => p.lesson_id)));
      }

      setLoading(false);
    };
    fetchData();
  }, [user, courseId]);

  const markLessonComplete = useCallback(async (lessonId: string) => {
    if (!enrollment || !user || completedLessons.has(lessonId)) return;

    const { error } = await supabase.from("lesson_progress").upsert(
      {
        user_id: user.id,
        enrollment_id: enrollment.id,
        lesson_id: lessonId,
        completed: true,
        completed_at: new Date().toISOString(),
      },
      { onConflict: "enrollment_id,lesson_id" }
    );

    if (!error) {
      setCompletedLessons((prev) => new Set([...prev, lessonId]));
    }
  }, [enrollment, user, completedLessons]);

  const goToNextLesson = useCallback(() => {
    if (currentIndex < allLessons.length - 1) {
      setCurrentLesson(allLessons[currentIndex + 1]);
      setSidebarOpen(false);
    }
  }, [currentIndex, allLessons]);

  const handleLessonClick = (lesson: Lesson) => {
    setCurrentLesson(lesson);
    setSidebarOpen(false);
  };

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      next.has(moduleId) ? next.delete(moduleId) : next.add(moduleId);
      return next;
    });
  };

  const getIcon = (type: string, isCompleted: boolean, isCurrent: boolean) => {
    if (isCompleted) return <CheckCircle className="h-4 w-4 text-success shrink-0" />;
    if (isCurrent) return <PlayCircle className="h-4 w-4 text-primary shrink-0 animate-pulse" />;
    if (type === "video") return <PlayCircle className="h-4 w-4 text-muted-foreground shrink-0" />;
    if (type === "file") return <FileText className="h-4 w-4 text-muted-foreground shrink-0" />;
    return <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />;
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (notEnrolled) {
    return <Navigate to={`/courses/${courseId}`} replace />;
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Top bar */}
      <header className="flex h-12 items-center gap-3 border-b border-border bg-card px-3 shrink-0">
        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
          <Link to="/dashboard">
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-sm font-semibold truncate flex-1">{courseTitle}</h1>
        <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
          <span>{progressPercent}% complete</span>
          <Progress value={progressPercent} className="h-1.5 w-24" />
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 lg:hidden"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main content area */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          {currentLesson ? (
            <>
              {/* Video / Content area */}
              <div className="bg-black">
                {currentLesson.video_url ? (
                  <div className="mx-auto max-w-5xl aspect-video">
                    <iframe
                      src={currentLesson.video_url}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title={currentLesson.title}
                    />
                  </div>
                ) : (
                  <div className="mx-auto max-w-5xl aspect-video flex items-center justify-center">
                    <div className="text-center text-white/60">
                      <BookOpen className="h-12 w-12 mx-auto mb-2" />
                      <p className="text-sm">Text Lesson</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Lesson info + actions */}
              <div className="p-4 md:p-6 max-w-5xl mx-auto w-full">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h2 className="text-lg font-semibold">{currentLesson.title}</h2>
                    {currentLesson.duration_minutes && (
                      <p className="text-xs text-muted-foreground mt-1">{currentLesson.duration_minutes} min</p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {!completedLessons.has(currentLesson.id) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markLessonComplete(currentLesson.id)}
                        className="gap-1.5"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        Mark Complete
                      </Button>
                    )}
                    {currentIndex < allLessons.length - 1 && (
                      <Button
                        size="sm"
                        onClick={() => {
                          markLessonComplete(currentLesson.id);
                          goToNextLesson();
                        }}
                        className="gap-1.5"
                      >
                        Next <SkipForward className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Text content */}
                {currentLesson.content && (
                  <div className="prose prose-sm max-w-none dark:prose-invert mt-4 rounded-lg border bg-card p-4">
                    <div dangerouslySetInnerHTML={{ __html: currentLesson.content }} />
                  </div>
                )}

                {/* File download */}
                {currentLesson.file_url && (
                  <div className="mt-4">
                    <Button variant="outline" size="sm" asChild>
                      <a href={currentLesson.file_url} target="_blank" rel="noopener noreferrer" className="gap-1.5">
                        <FileText className="h-3.5 w-3.5" /> Download Resource
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-muted-foreground">
              <p>Select a lesson to begin</p>
            </div>
          )}
        </div>

        {/* Sidebar - Course content */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}
        <aside
          className={`fixed inset-y-12 right-0 z-50 w-80 transform border-l border-border bg-card transition-transform duration-200 lg:static lg:translate-x-0 lg:w-80 lg:shrink-0 ${
            sidebarOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-border p-3">
            <h3 className="text-sm font-semibold">Course Content</h3>
            <span className="text-xs text-muted-foreground">
              {completedCount}/{totalLessons} lessons
            </span>
          </div>
          <ScrollArea className="h-[calc(100%-3rem)]">
            <div className="p-2">
              {modules.map((mod) => (
                <div key={mod.id} className="mb-1">
                  <button
                    onClick={() => toggleModule(mod.id)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs font-semibold hover:bg-muted transition-colors"
                  >
                    {expandedModules.has(mod.id) ? (
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    )}
                    <span className="truncate">{mod.title}</span>
                  </button>
                  {expandedModules.has(mod.id) && (
                    <div className="ml-2">
                      {mod.lessons.map((lesson) => {
                        const isCurrent = currentLesson?.id === lesson.id;
                        const isCompleted = completedLessons.has(lesson.id);
                        return (
                          <button
                            key={lesson.id}
                            onClick={() => handleLessonClick(lesson)}
                            className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs transition-colors ${
                              isCurrent
                                ? "bg-primary/10 text-primary font-medium"
                                : isCompleted
                                ? "text-muted-foreground hover:bg-muted"
                                : "text-foreground hover:bg-muted"
                            }`}
                          >
                            {getIcon(lesson.lesson_type, isCompleted, isCurrent)}
                            <span className="truncate flex-1">{lesson.title}</span>
                            {lesson.duration_minutes && (
                              <span className="text-[10px] text-muted-foreground shrink-0">
                                {lesson.duration_minutes}m
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </aside>
      </div>
    </div>
  );
};

export default CourseLearning;
