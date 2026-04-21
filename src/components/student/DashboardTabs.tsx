import { useNavigate } from "react-router-dom";
import { BookOpen, ClipboardList, MessagesSquare, Award, Compass } from "lucide-react";

const tabs = [
  { id: "courses", label: "My Courses", icon: BookOpen, href: "/student/courses" },
  { id: "assignments", label: "Assignments", icon: ClipboardList, href: "/dashboard?tab=assignments" },
  { id: "discussions", label: "Discussions", icon: MessagesSquare, href: "/dashboard?tab=discussions" },
  { id: "certificates", label: "Certificates", icon: Award, href: "/dashboard?tab=certificates" },
  { id: "explore", label: "Explore", icon: Compass, href: "/courses" },
];

interface DashboardTabsProps {
  active: string;
}

const DashboardTabs = ({ active }: DashboardTabsProps) => {
  const navigate = useNavigate();
  return (
    <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-card border border-border p-1.5">
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => navigate(tab.href)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

export default DashboardTabs;
