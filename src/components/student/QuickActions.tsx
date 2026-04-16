import { Link } from "react-router-dom";
import { BookOpen, Library, HelpCircle } from "lucide-react";

const actions = [
  {
    label: "Course Registration",
    description: "Registration and start of your training courses",
    icon: BookOpen,
    href: "/courses",
    gradient: true,
  },
  {
    label: "Library and Information Services",
    description: "Search and find literature",
    icon: Library,
    href: "/dashboard?tab=info",
    gradient: false,
  },
  {
    label: "FAQ",
    description: "Questions and answers about your studies",
    icon: HelpCircle,
    href: "/dashboard?tab=help",
    gradient: false,
  },
];

const QuickActions = () => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
    {actions.map((a, i) => (
      <Link
        key={a.label}
        to={a.href}
        className={`group rounded-xl p-5 transition-all hover:shadow-md ${
          i === 0
            ? "gradient-hero text-primary-foreground"
            : "bg-card border border-border hover:border-primary/30"
        }`}
      >
        <div
          className={`mb-3 flex h-12 w-12 items-center justify-center rounded-lg ${
            i === 0 ? "bg-primary-foreground/20" : "bg-muted"
          }`}
        >
          <a.icon className={`h-6 w-6 ${i === 0 ? "text-primary-foreground" : "text-primary"}`} />
        </div>
        <h3 className={`font-semibold text-sm ${i === 0 ? "" : "text-foreground"}`}>{a.label}</h3>
        <p className={`mt-1 text-xs ${i === 0 ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
          {a.description}
        </p>
      </Link>
    ))}
  </div>
);

export default QuickActions;
