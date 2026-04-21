import { Link } from "react-router-dom";
import {
  Compass, GraduationCap, PlayCircle, FileCheck, Users, UserCircle, Lock,
} from "lucide-react";

interface Capability {
  title: string;
  icon: typeof Compass;
  color: string;
  bg: string;
  features: { label: string; allowed: boolean; href?: string }[];
}

const capabilities: Capability[] = [
  {
    title: "Discovery",
    icon: Compass,
    color: "text-info",
    bg: "bg-info/10",
    features: [
      { label: "Browse catalog", allowed: true, href: "/courses" },
      { label: "Filters & categories", allowed: true, href: "/categories" },
      { label: "Reviews & previews", allowed: true },
      { label: "Wishlist", allowed: true },
    ],
  },
  {
    title: "Enrollment",
    icon: GraduationCap,
    color: "text-primary",
    bg: "bg-primary/10",
    features: [
      { label: "Self-enroll", allowed: true },
      { label: "Apply coupons", allowed: true },
      { label: "Instructor invite", allowed: true },
      { label: "Drop course", allowed: true },
    ],
  },
  {
    title: "Learning",
    icon: PlayCircle,
    color: "text-success",
    bg: "bg-success/10",
    features: [
      { label: "Watch lessons", allowed: true },
      { label: "Download materials", allowed: true },
      { label: "Track progress", allowed: true },
      { label: "Playback controls", allowed: true },
    ],
  },
  {
    title: "Assessments",
    icon: FileCheck,
    color: "text-warning",
    bg: "bg-warning/10",
    features: [
      { label: "Take quizzes", allowed: true },
      { label: "Submit assignments", allowed: true },
      { label: "View grades", allowed: true },
      { label: "Edit grading rubric", allowed: false },
    ],
  },
  {
    title: "Community",
    icon: Users,
    color: "text-info",
    bg: "bg-info/10",
    features: [
      { label: "Forums & Q&A", allowed: true },
      { label: "Reply & upvote", allowed: true },
      { label: "Message instructor", allowed: true },
      { label: "Moderate posts", allowed: false },
    ],
  },
  {
    title: "Profile",
    icon: UserCircle,
    color: "text-primary",
    bg: "bg-primary/10",
    features: [
      { label: "Learning history", allowed: true },
      { label: "Certificates", allowed: true, href: "/dashboard?tab=certificates" },
      { label: "Notifications", allowed: true },
      { label: "Profile settings", allowed: true },
    ],
  },
];

const CapabilitiesGrid = () => {
  return (
    <section>
      <div className="mb-4">
        <h2 className="text-lg font-bold text-foreground">What you can do</h2>
        <p className="text-sm text-muted-foreground">Your full learner toolkit</p>
      </div>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {capabilities.map((cap) => (
          <div
            key={cap.title}
            className="rounded-2xl border border-border bg-card p-5 hover:border-primary/30 hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${cap.bg}`}>
                <cap.icon className={`h-5 w-5 ${cap.color}`} />
              </div>
              <h3 className="font-semibold text-foreground">{cap.title}</h3>
            </div>
            <ul className="space-y-2">
              {cap.features.map((f) => {
                const content = (
                  <span className={`flex items-center justify-between text-sm ${
                    f.allowed ? "text-foreground" : "text-muted-foreground/60 line-through"
                  }`}>
                    <span className="flex items-center gap-2">
                      <span className={`h-1.5 w-1.5 rounded-full ${f.allowed ? "bg-success" : "bg-muted-foreground/40"}`} />
                      {f.label}
                    </span>
                    {!f.allowed && (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider">
                        <Lock className="h-2.5 w-2.5" />
                        Restricted
                      </span>
                    )}
                  </span>
                );
                return (
                  <li key={f.label}>
                    {f.allowed && f.href ? (
                      <Link to={f.href} className="block hover:text-primary transition-colors">
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CapabilitiesGrid;
