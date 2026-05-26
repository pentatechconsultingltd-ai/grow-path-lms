import { useEffect, useState, useCallback } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  PlayCircle, FileText, BookOpen, CheckCircle, ChevronLeft,
  ChevronDown, ChevronRight, Menu, X, SkipForward
} from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import LessonDiscussion from "@/components/learning/LessonDiscussion";
import LessonQuiz from "@/components/learning/LessonQuiz";
import LessonResources from "@/components/learning/LessonResources";
import VideoPlayer from "@/components/learning/VideoPlayer";
import CertificateGenerator from "@/components/learning/CertificateGenerator";
import { PageLoading } from "@/components/ui/skeletons";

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
  discussion_enabled?: boolean;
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
  const [studentName, setStudentName] = useState("Student");

  const allLessons = modules.flatMap((m) => m.lessons);
  const currentIndex = allLessons.findIndex((l) => l.id === currentLesson?.id);
  const totalLessons = allLessons.length;
  const completedCount = completedLessons.size;
  const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  useEffect(() => {
    if (!user || !courseId) return;

    const fetchData = async () => {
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

      // Stamp last accessed for "Continue" on dashboard
      supabase
        .from("enrollments")
        .update({ last_accessed_at: new Date().toISOString() })
        .eq("id", enrollData.id)
        .then(() => {});

      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();
      if (profileData?.full_name) setStudentName(profileData.full_name);

      const { data: courseData } = await supabase
        .from("courses")
        .select("title")
        .eq("id", courseId)
        .single();
      if (courseData) setCourseTitle(courseData.title);

      const { data: modulesData } = await supabase
        .from("modules")
        .select("id, title, position, lessons(id, title, lesson_type, duration_minutes, position, video_url, content, file_url, module_id, discussion_enabled)")
        .eq("course_id", courseId)
        .order("position");

      if (modulesData) {
        const sorted = (modulesData as unknown as Module[]).map((m) => ({
          ...m,
          lessons: m.lessons?.sort((a, b) => a.position - b.position) || [],
        }));
        setModules(sorted);
        setExpandedModules(new Set(sorted.map((m) => m.id)));
        const firstLesson = sorted[0]?.lessons[0];
        if (firstLesson) setCurrentLesson(firstLesson);
      }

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

  // Auto-complete enrollment when all lessons done
  useEffect(() => {
    if (!enrollment || totalLessons === 0 || completedCount < totalLessons) return;
    if (enrollment.completed_at) return;
    supabase.from("enrollments").update({ completed_at: new Date().toISOString() }).eq("id", enrollment.id).then(() => {
      setEnrollment((prev) => prev ? { ...prev, completed_at: new Date().toISOString() } : prev);
    });
  }, [completedCount, totalLessons, enrollment]);

  const markLessonComplete = useCallback(async (lessonId: string) => {
    if (!enrollment || !user || completedLessons.has(lessonId)) return;
    const { error } = await supabase.from("lesson_progress").upsert(
      { user_id: user.id, enrollment_id: enrollment.id, lesson_id: lessonId, completed: true, completed_at: new Date().toISOString() },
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
      <PageLoading />
    );
  }

  if (notEnrolled) return <Navigate to={`/courses/${courseId}`} replace />;

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Top bar */}
      <header className="flex h-12 items-center gap-3 border-b border-border bg-card px-3 shrink-0">
        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
          <Link to="/dashboard"><ChevronLeft className="h-4 w-4" /></Link>
        </Button>
        <h1 className="text-sm font-semibold truncate flex-1">{courseTitle}</h1>
        <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
          <span>{progressPercent}%</span>
          <Progress value={progressPercent} className="h-1.5 w-24" />
        </div>
        <CertificateGenerator courseId={courseId!} courseTitle={courseTitle} studentName={studentName} progressPercent={progressPercent} />
        <Button variant="ghost" size="icon" className="h-8 w-8 lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          {currentLesson ? (
            <>
              {/* Video */}
              {(() => {
                const isVideoFile = (u?: string | null) =>
                  !!u && (/\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(u) ||
                  /youtube\.com|youtu\.be|vimeo\.com|player\.vimeo|loom\.com|wistia/i.test(u));
                const videoSrc =
                  currentLesson.video_url ||
                  (currentLesson.lesson_type === "video" ? currentLesson.file_url : null) ||
                  (isVideoFile(currentLesson.file_url) ? currentLesson.file_url : null);
                return (
                  <div className="bg-black">
                    {videoSrc ? (
                      <VideoPlayer
                        src={videoSrc}
                        lessonId={currentLesson.id}
                        title={currentLesson.title}
                        onCompleteThreshold={() => markLessonComplete(currentLesson.id)}
                      />
                    ) : (
                      <div className="mx-auto max-w-5xl aspect-video flex items-center justify-center">
                        <div className="text-center text-white/60">
                          <BookOpen className="h-12 w-12 mx-auto mb-2" />
                          <p className="text-sm">Text Lesson</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Lesson info + tabs */}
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
                      <Button size="sm" variant="outline" onClick={() => markLessonComplete(currentLesson.id)} className="gap-1.5">
                        <CheckCircle className="h-3.5 w-3.5" /> Mark Complete
                      </Button>
                    )}
                    {currentIndex < allLessons.length - 1 && (
                      <Button size="sm" onClick={() => { markLessonComplete(currentLesson.id); goToNextLesson(); }} className="gap-1.5">
                        Next <SkipForward className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                <Tabs defaultValue="content" className="mt-4">
                  <TabsList>
                    <TabsTrigger value="content">Content</TabsTrigger>
                    <TabsTrigger value="resources">Resources</TabsTrigger>
                    <TabsTrigger value="quiz">Quiz</TabsTrigger>
                    {currentLesson.discussion_enabled !== false && (
                      <TabsTrigger value="discussion">Discussion</TabsTrigger>
                    )}
                  </TabsList>

                  <TabsContent value="content" className="mt-4">
                    {currentLesson.content && (
                      <div className="prose prose-sm max-w-none dark:prose-invert rounded-lg border bg-card p-4">
                        <div dangerouslySetInnerHTML={{ __html: currentLesson.content }} />
                      </div>
                    )}
                    {currentLesson.file_url && currentLesson.lesson_type !== "video" && (
                      <div className="mt-4">
                        <Button variant="outline" size="sm" asChild>
                          <a href={currentLesson.file_url} target="_blank" rel="noopener noreferrer" className="gap-1.5">
                            <FileText className="h-3.5 w-3.5" /> Download Resource
                          </a>
                        </Button>
                      </div>
                    )}
                    {!currentLesson.content && !currentLesson.file_url && (
                      <p className="text-sm text-muted-foreground py-4">No additional content for this lesson.</p>
                    )}
                  </TabsContent>

                  <TabsContent value="resources" className="mt-4">
                    <LessonResources lessonId={currentLesson.id} courseId={courseId!} />
                  </TabsContent>

                  <TabsContent value="quiz" className="mt-4">
                    <LessonQuiz lessonId={currentLesson.id} />
                  </TabsContent>

                  {currentLesson.discussion_enabled !== false && (
                    <TabsContent value="discussion" className="mt-4">
                      <LessonDiscussion lessonId={currentLesson.id} />
                    </TabsContent>
                  )}
                </Tabs>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-muted-foreground">
              <p>Select a lesson to begin</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />}
        <aside className={`fixed inset-y-12 right-0 z-50 w-80 transform border-l border-border bg-card transition-transform duration-200 lg:static lg:translate-x-0 lg:w-80 lg:shrink-0 ${sidebarOpen ? "translate-x-0" : "translate-x-full"}`}>
          <div className="flex items-center justify-between border-b border-border p-3">
            <h3 className="text-sm font-semibold">Course Content</h3>
            <span className="text-xs text-muted-foreground">{completedCount}/{totalLessons}</span>
          </div>
          <ScrollArea className="h-[calc(100%-3rem)]">
            <div className="p-2">
              {modules.map((mod) => (
                <div key={mod.id} className="mb-1">
                  <button onClick={() => toggleModule(mod.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs font-semibold hover:bg-muted transition-colors">
                    {expandedModules.has(mod.id) ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                    <span className="truncate">{mod.title}</span>
                  </button>
                  {expandedModules.has(mod.id) && (
                    <div className="ml-2">
                      {mod.lessons.map((lesson) => {
                        const isCurrent = currentLesson?.id === lesson.id;
                        const isCompleted = completedLessons.has(lesson.id);
                        return (
                          <button key={lesson.id} onClick={() => handleLessonClick(lesson)} className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs transition-colors ${isCurrent ? "bg-primary/10 text-primary font-medium" : isCompleted ? "text-muted-foreground hover:bg-muted" : "text-foreground hover:bg-muted"}`}>
                            {getIcon(lesson.lesson_type, isCompleted, isCurrent)}
                            <span className="truncate flex-1">{lesson.title}</span>
                            {lesson.duration_minutes && <span className="text-[10px] text-muted-foreground shrink-0">{lesson.duration_minutes}m</span>}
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
