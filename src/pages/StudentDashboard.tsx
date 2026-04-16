import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { User } from "lucide-react";
import StudentSidebar from "@/components/student/StudentSidebar";
import QuickActions from "@/components/student/QuickActions";
import CourseGrid from "@/components/student/CourseGrid";
import NewsFeed from "@/components/student/NewsFeed";
import Appointments from "@/components/student/Appointments";
import CertificatesList from "@/components/student/CertificatesList";
import { useSearchParams } from "react-router-dom";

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
  const [enrollments, setEnrollments] = useState<EnrolledCourse[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, { completed: number; total: number }>>({});
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<{ full_name: string | null } | null>(null);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      // Fetch profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();
      setProfile(profileData);

      // Fetch enrollments
      const { data: enrollData } = await supabase
        .from("enrollments")
        .select("id, course_id, enrolled_at, completed_at, courses(id, title, category, thumbnail_url, level)")
        .eq("user_id", user.id)
        .order("enrolled_at", { ascending: false });

      const enrollments = (enrollData || []) as unknown as EnrolledCourse[];
      setEnrollments(enrollments);

      // Fetch lesson progress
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
  const currentTab = searchParams.get("tab");
  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Student";

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-muted/30">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const renderContent = () => {
    if (currentTab === "certificates") return <CertificatesList />;
    // Default dashboard
    return (
      <div className="flex gap-6">
        <div className="flex-1 min-w-0 space-y-8">
          <QuickActions />
          <CourseGrid enrollments={enrollments} progressMap={progressMap} />
        </div>
        <div className="hidden xl:flex flex-col gap-4 w-72 shrink-0">
          <NewsFeed />
          <Appointments />
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      <StudentSidebar />

      {/* Main area */}
      <div className="flex-1 overflow-y-auto">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between bg-background/80 backdrop-blur-sm border-b border-border px-6 py-4 lg:px-8">
          <h1 className="text-xl font-semibold text-foreground md:text-2xl">
            Hi, <span className="font-bold">{displayName}!</span>
          </h1>
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card">
            <User className="h-4 w-4 text-muted-foreground" />
          </div>
        </header>

        <div className="px-6 py-6 lg:px-8">
          {/* Content grid: main + right sidebar */}
          <div className="flex gap-6">
            {/* Main content */}
            <div className="flex-1 min-w-0 space-y-8">
              <QuickActions />
              <CourseGrid enrollments={enrollments} progressMap={progressMap} />
            </div>

            {/* Right sidebar — News & Appointments */}
            <div className="hidden xl:flex flex-col gap-4 w-72 shrink-0">
              <NewsFeed />
              <Appointments />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
