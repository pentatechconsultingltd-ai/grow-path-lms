import { Link } from "react-router-dom";
import { BookOpen, ChevronRight, Play, LayoutGrid, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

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

interface CourseGridProps {
  enrollments: EnrolledCourse[];
  progressMap: Record<string, { completed: number; total: number }>;
}

const CourseGrid = ({ enrollments, progressMap }: CourseGridProps) => {
  const inProgressCount = enrollments.filter((e) => !e.completed_at).length;
  const completedCount = enrollments.filter((e) => e.completed_at).length;

  const getProgressPercent = (enrollmentId: string) => {
    const p = progressMap[enrollmentId];
    if (!p || p.total === 0) return 0;
    return Math.round((p.completed / p.total) * 100);
  };

  return (
    <section>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-foreground">Courses</h2>
          <Link to="/courses" className="text-muted-foreground hover:text-primary">
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <LayoutGrid className="h-3.5 w-3.5 text-info" />
            {inProgressCount} active
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
            {completedCount} completed
          </span>
        </div>
      </div>

      {enrollments.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
          <p className="font-medium text-foreground">No courses yet</p>
          <p className="text-sm text-muted-foreground mt-1">Browse our catalog to find your first course</p>
          <Button className="mt-4" asChild>
            <Link to="/courses">Browse Courses</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
          {enrollments.map((enrollment) => {
            const progress = getProgressPercent(enrollment.id);
            return (
              <Link
                key={enrollment.id}
                to={`/course/${enrollment.course_id}/learn`}
                className="group"
              >
                <Card className="overflow-hidden border border-border hover:shadow-lg transition-all hover:border-primary/30 h-full">
                  {/* Thumbnail */}
                  <div className="relative aspect-[4/3] bg-muted overflow-hidden">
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
                    <h3 className="font-semibold text-sm line-clamp-2 text-foreground mb-1">
                      {enrollment.courses.title}
                    </h3>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wide mb-3">
                      {enrollment.courses.category}
                    </p>

                    {/* Progress bar */}
                    <Progress value={progress} className="h-1.5 mb-1" />
                    <p className="text-[10px] text-muted-foreground">
                      {progress}% complete · {progressMap[enrollment.id]?.completed || 0}/{progressMap[enrollment.id]?.total || 0} lessons
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default CourseGrid;
