import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Props {
  creatorRole?: "admin" | "instructor" | null;
  creatorName?: string | null;
  assignedInstructorName?: string | null;
}

const initialsFor = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";

const InstructorCell = ({ creatorRole, creatorName, assignedInstructorName }: Props) => {
  if (assignedInstructorName) {
    const initials = initialsFor(assignedInstructorName);
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-success/15 text-success text-[11px] font-semibold">
              {initials}
            </div>
            <span className="text-sm">{assignedInstructorName}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent>Assigned instructor</TooltipContent>
      </Tooltip>
    );
  }

  // Admin-created course with no assigned instructor
  if (creatorRole === "admin") {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 text-primary text-[11px] font-semibold">
              AD
            </div>
            <span className="text-sm">Admin</span>
            <Badge variant="outline" className="text-[10px] py-0 px-1.5">Creator</Badge>
          </div>
        </TooltipTrigger>
        <TooltipContent>Created by {creatorName || "Admin"} (Admin)</TooltipContent>
      </Tooltip>
    );
  }

  // Fallback: unassigned, no admin attribution
  return (
    <span className="text-xs italic text-muted-foreground">Unassigned</span>
  );
};

export default InstructorCell;
