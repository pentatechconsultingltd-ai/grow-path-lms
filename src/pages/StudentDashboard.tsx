import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import StudentSidebar from "@/components/student/StudentSidebar";
import ProfileMenu from "@/components/student/ProfileMenu";
import NotificationBell from "@/components/student/NotificationBell";
import DashboardHero from "@/components/student/DashboardHero";
import DashboardTabs from "@/components/student/DashboardTabs";
import EnrolledCourses from "@/components/student/EnrolledCourses";
import Achievements from "@/components/student/Achievements";
import CapabilitiesGrid from "@/components/student/CapabilitiesGrid";
import NewsFeed from "@/components/student/NewsFeed";
import Appointments from "@/components/student/Appointments";
import CertificatesList from "@/components/student/CertificatesList";
import { useNavigate, useSearchParams } from "react-router-dom";
import SearchBar from "@/components/search/SearchBar";
import { PageLoading } from "@/components/ui/skeletons";

interface EnrolledCourse {
  id: string;
  course_id: string;
  enrolled_at: string;
  completed_at: string | null;
  last_accessed_at?: string | null;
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
  const [streakDays, setStreakDays] = useState(0);
  const [completedLessonCount, setCompletedLessonCount] = useState(0);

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
        .select("id, course_id, enrolled_at, completed_at, last_accessed_at, courses(id, title, category, thumbnail_url, level, instructor_id)")
        .eq("user_id", user.id)
        .order("enrolled_at", { ascending: false });

      const enrollments = (enrollData || []) as unknown as EnrolledCourse[];

      // Fetch instructor names
      const instructorIds = [...new Set(enrollments.map((e) => e.courses.instructor_id).filter(Boolean))];
      if (instructorIds.length > 0) {
        const { data: instructorData } = await (supabase as any)
          .from("public_profiles")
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

      // Streak: distinct consecutive days (ending today or yesterday) with completed lessons
      const { data: completedRows } = await supabase
        .from("lesson_progress")
        .select("completed_at")
        .eq("user_id", user.id)
        .eq("completed", true)
        .not("completed_at", "is", null)
        .order("completed_at", { ascending: false })
        .limit(500);

      setCompletedLessonCount(completedRows?.length || 0);

      const daySet = new Set<string>();
      (completedRows || []).forEach((r: any) => {
        if (r.completed_at) daySet.add(new Date(r.completed_at).toDateString());
      });
      let streak = 0;
      const cursor = new Date();
      // allow today OR yesterday as streak start
      if (!daySet.has(cursor.toDateString())) {
        cursor.setDate(cursor.getDate() - 1);
      }
      while (daySet.has(cursor.toDateString())) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      }
      setStreakDays(streak);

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
  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Student";

  // Compute streak from lesson_progress completed_at (handled in fetchData)

  // XP: 10 per lesson, 100 per certificate, 50 streak bonus if streak >= 7
  const xp = completedLessonCount * 10 + certificateCount * 100 + (streakDays >= 7 ? 50 : 0);
  const levelName =
    xp >= 2000 ? "Master" :
    xp >= 1000 ? "Expert" :
    xp >= 400 ? "Practitioner" :
    xp >= 100 ? "Scholar" : "Learner";

  // Pick primary course = most recent in-progress
  const tsOf = (e: EnrolledCourse) =>
    new Date(e.last_accessed_at || e.enrolled_at).getTime();
  const sortedByRecent = [...enrollments].sort((a, b) => tsOf(b) - tsOf(a));
  const primaryEnrollment =
    sortedByRecent.find((e) => e.last_accessed_at) ||
    sortedByRecent.find((e) => !e.completed_at) ||
    sortedByRecent[0];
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

  const avgProgress = enrollments.length
    ? Math.round(
        enrollments.reduce((acc, e) => {
          const p = progressMap[e.id];
          if (!p || p.total === 0) return acc;
          return acc + (p.completed / p.total) * 100;
        }, 0) / enrollments.length
      )
    : 0;

  if (loading) {
    return (
      <PageLoading />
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
        <DashboardHero
          studentName={displayName}
          streakDays={streakDays}
          xp={xp}
          levelName={levelName}
          primaryCourse={primaryCourse}
        />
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
          <form onSubmit={(e) => e.preventDefault()} className="relative flex-1 max-w-md hidden sm:block">
            <SearchBar />
          </form>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs text-muted-foreground">Signed in as</p>
              <p className="text-sm font-medium text-foreground truncate max-w-[180px]">{displayName}</p>
            </div>
            <NotificationBell />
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
