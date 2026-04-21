import { Link } from "react-router-dom";
import { Flame, Play, Calendar, Clock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface DashboardHeroProps {
  studentName: string;
  streakDays: number;
  primaryCourse: {
    id: string;
    title: string;
    progress: number;
    nextLiveClass?: string;
    nextDeadline?: string;
  } | null;
}

const DashboardHero = ({ studentName, streakDays, primaryCourse }: DashboardHeroProps) => {
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      {/* Welcome Card */}
      <div className="lg:col-span-1 rounded-2xl border border-border bg-card p-6 flex flex-col justify-between min-h-[180px] animate-fade-in">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Welcome back</p>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">
            {studentName}
            <span className="text-primary">.</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-2">Keep up the great momentum today.</p>
        </div>
        <div className="mt-4 inline-flex items-center gap-2 self-start rounded-full bg-warning/10 px-3 py-1.5 border border-warning/30">
          <Flame className="h-4 w-4 text-warning" />
          <span className="text-sm font-semibold text-foreground">{streakDays} day streak</span>
        </div>
      </div>

      {/* Primary Course Card */}
      <div className="lg:col-span-2 rounded-2xl gradient-hero p-6 text-primary-foreground relative overflow-hidden animate-fade-in">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-foreground/5 rounded-full blur-3xl -translate-y-20 translate-x-20" />
        <div className="relative">
          {primaryCourse ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs uppercase tracking-wider text-primary-foreground/70">Continue learning</span>
                <span className="text-xs font-bold bg-primary-foreground/15 px-2.5 py-1 rounded-full">
                  {primaryCourse.progress}% complete
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-bold mb-3">{primaryCourse.title}</h2>

              <div className="mb-4">
                <Progress
                  value={primaryCourse.progress}
                  className="h-2 bg-primary-foreground/20 [&>div]:bg-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-primary-foreground/70" />
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-primary-foreground/60">Next class</p>
                    <p className="font-medium">{primaryCourse.nextLiveClass || "Not scheduled"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-primary-foreground/70" />
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-primary-foreground/60">Deadline</p>
                    <p className="font-medium">{primaryCourse.nextDeadline || "None upcoming"}</p>
                  </div>
                </div>
              </div>

              <Button
                asChild
                size="sm"
                className="bg-primary-foreground text-primary hover:bg-primary-foreground/90"
              >
                <Link to={`/course/${primaryCourse.id}/learn`}>
                  <Play className="h-4 w-4 mr-1.5 fill-current" />
                  Resume Lesson
                </Link>
              </Button>
            </>
          ) : (
            <div className="flex flex-col items-start justify-center min-h-[140px]">
              <h2 className="text-xl md:text-2xl font-bold mb-2">Start your learning journey</h2>
              <p className="text-sm text-primary-foreground/80 mb-4">
                Browse our catalog and enroll in your first course.
              </p>
              <Button asChild size="sm" className="bg-primary-foreground text-primary hover:bg-primary-foreground/90">
                <Link to="/courses">
                  Explore Courses
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default DashboardHero;
