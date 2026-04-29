import { Link } from "react-router-dom";
import { Flame, Play, ArrowRight } from "lucide-react";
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
  stats?: {
    enrolled: number;
    certificates: number;
    avgProgress: number;
  };
}

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
    {children}
  </p>
);

const MetricChip = ({ label, value }: { label: string; value: string | number }) => (
  <div className="rounded-md bg-muted px-2 py-1 flex-1 min-w-0">
    <p className="text-[9px] text-muted-foreground truncate leading-tight">{label}</p>
    <p className="text-xs font-semibold tabular-nums text-foreground leading-tight">{value}</p>
  </div>
);

const DashboardHero = ({ studentName, streakDays, primaryCourse, stats }: DashboardHeroProps) => {
  return (
    <section className="grid gap-2 lg:grid-cols-2">
      {/* LEFT — Welcome card */}
      <div className="rounded-lg border border-border bg-card p-3 shadow-sm flex flex-col gap-2.5 animate-fade-in">
        <div className="inline-flex items-center gap-1 self-start rounded-full bg-amber/10 px-1.5 py-0.5 border border-amber/20">
          <Flame className="h-2.5 w-2.5 text-amber" />
          <span className="text-[9px] font-medium text-amber">{streakDays}-day streak</span>
        </div>

        <div>
          <h1 className="text-sm font-semibold tracking-tight text-foreground">
            Welcome back, {studentName}.
          </h1>
          <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
            Small steps every day add up. Let's keep the momentum going.
          </p>
        </div>

        {stats && (
          <div className="flex items-stretch gap-1 mt-auto">
            <MetricChip label="Enrolled" value={stats.enrolled} />
            <MetricChip label="Certificates" value={stats.certificates} />
            <MetricChip label="Avg. progress" value={`${stats.avgProgress}%`} />
          </div>
        )}
      </div>

      {/* RIGHT — Continue Learning card */}
      <div className="rounded-lg border border-border border-l-4 border-l-primary bg-card p-3 shadow-sm flex flex-col animate-fade-in">
        {primaryCourse ? (
          <>
            <div className="flex items-center justify-between mb-1">
              <Eyebrow>Continue learning</Eyebrow>
              <span className="text-[9px] font-medium text-teal tabular-nums">
                {primaryCourse.progress}% complete
              </span>
            </div>

            <h2 className="text-sm font-semibold tracking-tight text-foreground line-clamp-2">
              {primaryCourse.title}
            </h2>

            <div className="mt-2">
              <Progress
                value={primaryCourse.progress}
                className="h-1 bg-muted [&>div]:bg-teal"
              />
            </div>

            {(primaryCourse.nextLiveClass || primaryCourse.nextDeadline) && (
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                {primaryCourse.nextLiveClass && (
                  <span>
                    Next class:{" "}
                    <span className="text-foreground font-medium">{primaryCourse.nextLiveClass}</span>
                  </span>
                )}
                {primaryCourse.nextDeadline && (
                  <span>
                    Deadline:{" "}
                    <span className="text-coral font-medium">{primaryCourse.nextDeadline}</span>
                  </span>
                )}
              </div>
            )}

            <Button asChild size="sm" className="mt-2.5 self-start h-7 px-2.5 text-xs">
              <Link to={`/course/${primaryCourse.id}/learn`}>
                <Play className="h-3 w-3 mr-1 fill-current" />
                Resume lesson
              </Link>
            </Button>
          </>
        ) : (
          <div className="flex flex-col h-full justify-center">
            <Eyebrow>Get started</Eyebrow>
            <h2 className="text-sm font-semibold tracking-tight text-foreground mt-0.5">
              Start your learning journey
            </h2>
            <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
              Browse the catalog and enroll in your first course.
            </p>
            <Button asChild size="sm" className="mt-2 self-start h-7 px-2.5 text-xs">
              <Link to="/courses">
                Explore courses
                <ArrowRight className="h-3 w-3 ml-1" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};

export default DashboardHero;
