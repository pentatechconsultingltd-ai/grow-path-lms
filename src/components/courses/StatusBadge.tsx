import { Badge } from "@/components/ui/badge";

export type CourseStatus = "draft" | "under_review" | "published" | "archived";

interface Props {
  status: CourseStatus | string;
  variant?: "admin" | "instructor";
}

const STYLES: Record<string, string> = {
  draft: "bg-warning/10 text-warning border-warning/30",
  under_review: "bg-info/10 text-info border-info/30",
  published: "bg-success/10 text-success border-success/30",
  archived: "bg-muted text-muted-foreground border-border",
};

const LABELS_ADMIN: Record<string, string> = {
  draft: "Draft",
  under_review: "Under Review",
  published: "Published",
  archived: "Archived",
};

const LABELS_INSTRUCTOR: Record<string, string> = {
  draft: "In Progress",
  under_review: "Awaiting Approval",
  published: "Live",
  archived: "Archived",
};

const StatusBadge = ({ status, variant = "admin" }: Props) => {
  const labels = variant === "instructor" ? LABELS_INSTRUCTOR : LABELS_ADMIN;
  const cls = STYLES[status] || STYLES.draft;
  return (
    <Badge variant="outline" className={`${cls} text-xs font-medium`}>
      {labels[status] || status}
    </Badge>
  );
};

export default StatusBadge;
