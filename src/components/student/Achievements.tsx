import { Award, Flame, TrendingUp, Trophy } from "lucide-react";

interface AchievementsProps {
  certificateCount: number;
  streakDays: number;
  completedCount: number;
}

const Achievements = ({ certificateCount, streakDays, completedCount }: AchievementsProps) => {
  const badges = [
    {
      title: "First Certificate",
      description: certificateCount > 0 ? "Earned!" : "Complete a course to earn",
      icon: Award,
      unlocked: certificateCount > 0,
      gradient: "from-amber-500/20 to-orange-500/20",
      iconColor: "text-warning",
    },
    {
      title: `${streakDays}-Day Streak`,
      description: streakDays >= 7 ? "On fire 🔥" : "Keep it going!",
      icon: Flame,
      unlocked: streakDays > 0,
      gradient: "from-orange-500/20 to-red-500/20",
      iconColor: "text-destructive",
    },
    {
      title: "Top Performer",
      description: completedCount >= 3 ? "Top 10% learner" : "Complete 3 courses",
      icon: Trophy,
      unlocked: completedCount >= 3,
      gradient: "from-purple-500/20 to-pink-500/20",
      iconColor: "text-primary",
    },
    {
      title: "Rising Star",
      description: completedCount >= 1 ? "Great progress!" : "Finish your first course",
      icon: TrendingUp,
      unlocked: completedCount >= 1,
      gradient: "from-blue-500/20 to-cyan-500/20",
      iconColor: "text-info",
    },
  ];

  return (
    <section>
      <div className="mb-4">
        <h2 className="text-lg font-bold text-foreground">Achievements</h2>
        <p className="text-sm text-muted-foreground">Your learning milestones</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {badges.map((badge) => (
          <div
            key={badge.title}
            className={`relative rounded-2xl border border-border p-4 bg-gradient-to-br ${badge.gradient} transition-all hover:scale-[1.02] ${
              !badge.unlocked && "opacity-50 grayscale"
            }`}
          >
            <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-card border border-border mb-3`}>
              <badge.icon className={`h-5 w-5 ${badge.iconColor}`} />
            </div>
            <h3 className="font-semibold text-sm text-foreground">{badge.title}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{badge.description}</p>
            {badge.unlocked && (
              <span className="absolute top-3 right-3 h-2 w-2 rounded-full bg-success animate-pulse" />
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default Achievements;
