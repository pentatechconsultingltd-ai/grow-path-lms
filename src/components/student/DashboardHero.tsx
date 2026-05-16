import { Link } from "react-router-dom";
import { Flame, Play, ArrowRight, Sparkles } from "@/components/icons";
import { Button } from "@/components/ui/button";

interface DashboardHeroProps {
  studentName: string;
  streakDays: number;
  xp?: number;
  levelName?: string;
  primaryCourse: {
    id: string;
    title: string;
    progress: number;
  } | null;
}

/**
 * Compact hero bar — single horizontal strip, max ~80px tall.
 * Subtle brand-tinted background, not a dominant card.
 * Layout: greeting (left)  ·  streak + XP (center)  ·  Continue Learning pill (right)
 */
const DashboardHero = ({
  studentName,
  streakDays,
  xp = 0,
  levelName = "Learner",
  primaryCourse,
}: DashboardHeroProps) => {
  return (
    <section
      className="rounded-md border border-primary/10 bg-primary/[0.05] px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between animate-fade-in"
      aria-label="Dashboard hero"
    >
      {/* LEFT — greeting */}
      <div className="min-w-0">
        <h1 className="text-[18px] font-medium tracking-tight text-foreground/90 truncate">
          Welcome back, {studentName}.
        </h1>
        <p className="text-[11px] text-muted-foreground/90 leading-snug">
          Small steps every day — keep the momentum going.
        </p>
      </div>

      {/* CENTER — streak + XP */}
      <div className="flex items-center gap-2 shrink-0">
        {streakDays > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber/10 border border-amber/20 px-2 py-0.5">
            <Flame className="h-3 w-3 text-amber" />
            <span className="text-[10px] font-medium text-amber tabular-nums">
              {streakDays}-day streak
            </span>
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 border border-primary/15 px-2 py-0.5">
          <Sparkles className="h-3 w-3 text-primary" />
          <span className="text-[10px] font-medium text-primary tabular-nums">
            {xp} XP · {levelName}
          </span>
        </span>
      </div>

      {/* RIGHT — Continue Learning pill */}
      <div className="shrink-0">
        {primaryCourse ? (
          <Button
            asChild
            size="sm"
            className="h-9 rounded-full px-3 gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Link to={`/course/${primaryCourse.id}/learn`} className="flex items-center gap-2">
              <Play className="h-3.5 w-3.5 fill-current" />
              <span className="flex flex-col items-start leading-none">
                <span className="text-[9px] uppercase tracking-wider opacity-80">
                  Continue
                </span>
                <span className="text-xs font-semibold max-w-[160px] truncate">
                  {primaryCourse.title}
                </span>
              </span>
              <span className="ml-1 text-[10px] font-semibold tabular-nums opacity-90">
                {primaryCourse.progress}%
              </span>
            </Link>
          </Button>
        ) : (
          <Button asChild size="sm" className="h-9 rounded-full px-4 gap-1.5">
            <Link to="/courses">
              Explore courses
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        )}
      </div>
    </section>
  );
};

export default DashboardHero;
