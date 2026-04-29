import { Award, Flame, TrendingUp, Trophy, Lock } from "lucide-react";

interface AchievementsProps {
  certificateCount: number;
  streakDays: number;
  completedCount: number;
}

const Achievements = ({ certificateCount, streakDays, completedCount }: AchievementsProps) => {
  const badges = [
    {
      title: "First Certificate",
      description: certificateCount > 0 ? "Earned" : "Complete a course to earn",
      icon: Award,
      unlocked: certificateCount > 0,
      tone: "amber" as const,
    },
    {
      title: `${streakDays}-Day Streak`,
      description: streakDays >= 7 ? "On fire" : "Keep showing up",
      icon: Flame,
      unlocked: streakDays > 0,
      tone: "coral" as const,
    },
    {
      title: "Top Performer",
      description: completedCount >= 3 ? "Top 10% learner" : "Complete 3 courses",
      icon: Trophy,
      unlocked: completedCount >= 3,
      tone: "primary" as const,
    },
    {
      title: "Rising Star",
      description: completedCount >= 1 ? "Great progress" : "Finish your first course",
      icon: TrendingUp,
      unlocked: completedCount >= 1,
      tone: "teal" as const,
    },
  ];

  const toneClasses: Record<string, { bg: string; fg: string; ring: string }> = {
    amber: { bg: "bg-amber/10", fg: "text-amber", ring: "ring-amber/20" },
    coral: { bg: "bg-coral/10", fg: "text-coral", ring: "ring-coral/20" },
    primary: { bg: "bg-primary/10", fg: "text-primary", ring: "ring-primary/20" },
    teal: { bg: "bg-teal/10", fg: "text-teal", ring: "ring-teal/20" },
  };

  return (
    <section>
      <div className="mb-4">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">Achievements</h2>
        <p className="text-sm text-muted-foreground">Your learning milestones</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {badges.map((badge) => {
          const tone = toneClasses[badge.tone];
          const Icon = badge.unlocked ? badge.icon : Lock;
          return (
            <div
              key={badge.title}
              className={`relative rounded-xl border bg-card p-4 shadow-sm transition-all ${
                badge.unlocked
                  ? "border-border hover:border-foreground/20"
                  : "border-dashed border-border/60"
              }`}
            >
              <div
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ring-1 mb-3 ${
                  badge.unlocked ? `${tone.bg} ${tone.ring}` : "bg-muted ring-border/50"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${badge.unlocked ? tone.fg : "text-muted-foreground/60"}`}
                />
              </div>
              <h3
                className={`text-sm font-semibold tracking-tight ${
                  badge.unlocked ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {badge.title}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                {badge.description}
              </p>
              {badge.unlocked && (
                <span className={`absolute top-3 right-3 h-1.5 w-1.5 rounded-full bg-teal`} />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default Achievements;
