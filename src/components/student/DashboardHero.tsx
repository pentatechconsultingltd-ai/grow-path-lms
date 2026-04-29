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
  <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
    {children}
  </p>
);

const MetricChip = ({ label, value }: { label: string; value: string | number }) => (
  <div className="rounded-lg bg-muted px-3 py-2 flex-1 min-w-0">
    <p className="text-[11px] text-muted-foreground truncate">{label}</p>
    <p className="text-lg font-semibold tabular-nums text-foreground">{value}</p>
  </div>
);

const DashboardHero = ({ studentName, streakDays, primaryCourse, stats }: DashboardHeroProps) => {
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      {/* LEFT — Welcome card */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm flex flex-col gap-5 animate-fade-in">
        <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-amber/10 px-2.5 py-1 border border-amber/20">
          <Flame className="h-3.5 w-3.5 text-amber" />
          <span className="text-[11px] font-medium text-amber">{streakDays}-day streak</span>
        </div>

        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Welcome back, {studentName}.
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed mt-1">
            Small steps every day add up. Let's keep the momentum going.
          </p>
        </div>

        {stats && (
          <div className="flex items-stretch gap-2 mt-auto">
            <MetricChip label="Enrolled" value={stats.enrolled} />
            <MetricChip label="Certificates" value={stats.certificates} />
            <MetricChip label="Avg. progress" value={`${stats.avgProgress}%`} />
          </div>
        )}
      </div>

      {/* RIGHT — Continue Learning card */}
      <div className="rounded-xl border border-border border-l-4 border-l-primary bg-card p-6 shadow-sm flex flex-col animate-fade-in">
        {primaryCourse ? (
          <>
            <div className="flex items-center justify-between mb-2">
              <Eyebrow>Continue learning</Eyebrow>
              <span className="text-[11px] font-medium text-teal tabular-nums">
                {primaryCourse.progress}% complete
              </span>
            </div>

            <h2 className="text-lg font-semibold tracking-tight text-foreground line-clamp-2">
              {primaryCourse.title}
            </h2>

            <div className="mt-4">
              <Progress
                value={primaryCourse.progress}
                className="h-1.5 bg-muted [&>div]:bg-teal"
              />
            </div>

            {(primaryCourse.nextLiveClass || primaryCourse.nextDeadline) && (
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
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

            <Button asChild size="sm" className="mt-5 self-start">
              <Link to={`/course/${primaryCourse.id}/learn`}>
                <Play className="h-4 w-4 mr-1.5 fill-current" />
                Resume lesson
              </Link>
            </Button>
          </>
        ) : (
          <div className="flex flex-col h-full justify-center">
            <Eyebrow>Get started</Eyebrow>
            <h2 className="text-lg font-semibold tracking-tight text-foreground mt-1">
              Start your learning journey
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed mt-1">
              Browse the catalog and enroll in your first course.
            </p>
            <Button asChild size="sm" className="mt-4 self-start">
              <Link to="/courses">
                Explore courses
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};

export default DashboardHero;
