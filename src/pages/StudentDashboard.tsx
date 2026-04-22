import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import StudentSidebar from "@/components/student/StudentSidebar";
import ProfileMenu from "@/components/student/ProfileMenu";
import DashboardHero from "@/components/student/DashboardHero";
import DashboardTabs from "@/components/student/DashboardTabs";
import EnrolledCourses from "@/components/student/EnrolledCourses";
import Achievements from "@/components/student/Achievements";
import CapabilitiesGrid from "@/components/student/CapabilitiesGrid";
import NewsFeed from "@/components/student/NewsFeed";
import Appointments from "@/components/student/Appointments";
import CertificatesList from "@/components/student/CertificatesList";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

interface EnrolledCourse {
  id: string;
  course_id: string;
  enrolled_at: string;
  completed_at: string | null;
  instructor_name?: string;
  courses: {
    id: string;
    title: string;
    category: string;
    thumbnail_url: string | null;
    level: string;
    instructor_id?: string;
  };
}

interface LessonProgressRow {
  enrollment_id: string;
  completed: boolean;
}

const StudentDashboard = () => {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrolledCourse[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, { completed: number; total: number }>>({});
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<{ full_name: string | null } | null>(null);
  const [certificateCount, setCertificateCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();
      setProfile(profileData);

      const { data: enrollData } = await supabase
        .from("enrollments")
        .select("id, course_id, enrolled_at, completed_at, courses(id, title, category, thumbnail_url, level, instructor_id)")
        .eq("user_id", user.id)
        .order("enrolled_at", { ascending: false });

      const enrollments = (enrollData || []) as unknown as EnrolledCourse[];

      // Fetch instructor names
      const instructorIds = [...new Set(enrollments.map((e) => e.courses.instructor_id).filter(Boolean))];
      if (instructorIds.length > 0) {
        const { data: instructorData } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", instructorIds as string[]);
        const instMap: Record<string, string> = {};
        (instructorData || []).forEach((i) => {
          if (i.user_id) instMap[i.user_id] = i.full_name || "Instructor";
        });
        enrollments.forEach((e) => {
          e.instructor_name = e.courses.instructor_id ? instMap[e.courses.instructor_id] : undefined;
        });
      }

      setEnrollments(enrollments);

      // Certificates
      const { count } = await supabase
        .from("certificates")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);
      setCertificateCount(count || 0);

      // Lesson progress
      if (enrollments.length > 0) {
        const enrollmentIds = enrollments.map((e) => e.id);
        const { data: progressData } = await supabase
          .from("lesson_progress")
          .select("enrollment_id, completed")
          .in("enrollment_id", enrollmentIds);

        const courseIds = [...new Set(enrollments.map((e) => e.course_id))];
        const { data: modulesData } = await supabase
          .from("modules")
          .select("id, course_id, lessons(id)")
          .in("course_id", courseIds);

        const totalLessonsPerCourse: Record<string, number> = {};
        (modulesData || []).forEach((m: any) => {
          totalLessonsPerCourse[m.course_id] = (totalLessonsPerCourse[m.course_id] || 0) + (m.lessons?.length || 0);
        });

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

  const [searchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || "courses";
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/courses?q=${encodeURIComponent(q)}` : "/courses");
  };
  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Student";

  // Compute streak (simple approximation: based on most recent lesson completion days)
  const streakDays = 7; // TODO: compute from lesson_progress completed_at

  // Pick primary course = most recent in-progress
  const primaryEnrollment = enrollments.find((e) => !e.completed_at) || enrollments[0];
  const primaryProgress = primaryEnrollment ? (() => {
    const p = progressMap[primaryEnrollment.id];
    if (!p || p.total === 0) return 0;
    return Math.round((p.completed / p.total) * 100);
  })() : 0;

  const primaryCourse = primaryEnrollment ? {
    id: primaryEnrollment.course_id,
    title: primaryEnrollment.courses.title,
    progress: primaryProgress,
    nextLiveClass: undefined,
    nextDeadline: undefined,
  } : null;

  const completedCount = enrollments.filter((e) => e.completed_at).length;

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const renderContent = () => {
    if (currentTab === "certificates") {
      return (
        <div className="space-y-6">
          <DashboardTabs active={currentTab} />
          <CertificatesList />
        </div>
      );
    }

    return (
      <div className="space-y-8">
        <DashboardHero studentName={displayName} streakDays={streakDays} primaryCourse={primaryCourse} />
        <DashboardTabs active={currentTab} />

        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="space-y-8 min-w-0">
            <EnrolledCourses enrollments={enrollments} progressMap={progressMap} />
            <Achievements
              certificateCount={certificateCount}
              streakDays={streakDays}
              completedCount={completedCount}
            />
            
          </div>
          <aside className="hidden lg:flex flex-col gap-4">
            <NewsFeed />
            <Appointments />
          </aside>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <StudentSidebar />

      <div className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-background/80 backdrop-blur-md border-b border-border px-6 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="hidden md:flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Dashboard</span>
              <span className="text-sm font-semibold text-foreground">Learning Hub</span>
            </div>
          </div>
          <form onSubmit={handleSearch} className="relative flex-1 max-w-md hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses..."
              className="h-9 pl-9 rounded-full bg-muted/50 border-border focus-visible:ring-primary"
            />
          </form>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs text-muted-foreground">Signed in as</p>
              <p className="text-sm font-medium text-foreground truncate max-w-[180px]">{displayName}</p>
            </div>
            <ProfileMenu />
          </div>
        </header>

        <div className="px-6 py-6 lg:px-8 lg:py-8 max-w-[1600px] mx-auto">
          {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
