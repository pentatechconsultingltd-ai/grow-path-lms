import { Link } from "react-router-dom";
import { BookOpen, Play, CheckCircle2, ArrowRight, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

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
  };
}

interface EnrolledCoursesProps {
  enrollments: EnrolledCourse[];
  progressMap: Record<string, { completed: number; total: number }>;
}

const EnrolledCourses = ({ enrollments, progressMap }: EnrolledCoursesProps) => {
  const getProgress = (id: string) => {
    const p = progressMap[id];
    if (!p || p.total === 0) return 0;
    return Math.round((p.completed / p.total) * 100);
  };

  const getStatus = (enrollment: EnrolledCourse, progress: number) => {
    if (enrollment.completed_at || progress === 100) {
      return { label: "Completed", color: "bg-success/15 text-success border-success/30", icon: CheckCircle2 };
    }
    if (progress > 0) {
      return { label: "In Progress", color: "bg-info/15 text-info border-info/30", icon: Play };
    }
    return { label: "Not Started", color: "bg-primary/15 text-primary border-primary/30", icon: BookOpen };
  };

  const getActionLabel = (status: string) => {
    if (status === "Completed") return "View Certificate";
    if (status === "In Progress") return "Continue";
    return "Start Course";
  };

  if (enrollments.length === 0) {
    return (
      <section>
        <SectionHeader title="Enrolled Courses" subtitle="Pick up where you left off" />
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <BookOpen className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="font-semibold text-foreground">No courses enrolled yet</p>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Browse our catalog and start your first course today.
          </p>
          <Button asChild>
            <Link to="/courses">
              Explore Catalog
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section>
      <SectionHeader title="Enrolled Courses" subtitle="Pick up where you left off" />
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
        {enrollments.map((e) => {
          const progress = getProgress(e.id);
          const status = getStatus(e, progress);
          const StatusIcon = status.icon;
          return (
            <div
              key={e.id}
              className="group rounded-2xl border border-border bg-card overflow-hidden hover:border-primary/40 hover:shadow-lg transition-all animate-fade-in"
            >
              <div className="relative aspect-[16/9] bg-muted overflow-hidden">
                {e.courses.thumbnail_url ? (
                  <img
                    src={e.courses.thumbnail_url}
                    alt={e.courses.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                ) : (
                  <div className="gradient-hero w-full h-full flex items-center justify-center">
                    <BookOpen className="h-12 w-12 text-primary-foreground/40" />
                  </div>
                )}
                <Badge
                  variant="outline"
                  className={`absolute top-3 left-3 border ${status.color} backdrop-blur-sm`}
                >
                  <StatusIcon className="h-3 w-3 mr-1" />
                  {status.label}
                </Badge>
              </div>

              <div className="p-5">
                <h3 className="font-semibold tracking-tight text-base text-foreground line-clamp-2 mb-2">
                  {e.courses.title}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
                  <User className="h-3 w-3" />
                  <span>{e.instructor_name || "Instructor"}</span>
                </div>

                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1.5 text-xs">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-semibold tabular-nums text-foreground">{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-1.5 [&>div]:bg-teal" />
                </div>

                {status.label === "Completed" ? (
                  <div className="flex flex-col gap-2">
                    <Button
                      asChild
                      size="sm"
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      <Link to={`/course/${e.course_id}/learn`}>
                        Review Course
                        <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline" className="w-full">
                      <Link to="/dashboard?tab=certificates">View Certificate</Link>
                    </Button>
                  </div>
                ) : (
                  <Button
                    asChild
                    size="sm"
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    <Link to={`/course/${e.course_id}/learn`}>
                      {status.label === "In Progress" ? "Continue" : "Start"}
                      <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

const SectionHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <div className="mb-4">
    <h2 className="text-lg font-bold text-foreground">{title}</h2>
    {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
  </div>
);

export default EnrolledCourses;
