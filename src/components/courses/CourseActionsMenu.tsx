import { useNavigate } from "react-router-dom";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent,
  DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  MoreHorizontal, ExternalLink, Pencil, Eye, Copy, UserPlus, Trash2,
  CheckCircle2, EyeOff, Archive,
} from "@/components/icons";

export type ActionStatus = "draft" | "under_review" | "published" | "archived";

interface Props {
  courseId: string;
  status: ActionStatus | string;
  basePath: "/admin" | "/instructor";
  isAdmin: boolean;
  onEditInfo?: () => void;
  onAssignInstructor?: () => void;
  onChangeStatus?: (next: ActionStatus) => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onSubmitForReview?: () => void;
}

const CourseActionsMenu = ({
  courseId, status, basePath, isAdmin,
  onEditInfo, onAssignInstructor, onChangeStatus, onDuplicate, onDelete, onSubmitForReview,
}: Props) => {
  const navigate = useNavigate();
  const builderRoute = `${basePath}/course/${courseId}/curriculum`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="text-xs">Course actions</DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={() => navigate(builderRoute)}>
          <ExternalLink className="mr-2 h-4 w-4" /> Open Builder
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => window.open(`/courses/${courseId}`, "_blank")}>
          <Eye className="mr-2 h-4 w-4" /> Preview as Learner
        </DropdownMenuItem>
        {onEditInfo && (
          <DropdownMenuItem onClick={onEditInfo}>
            <Pencil className="mr-2 h-4 w-4" /> Edit Course Info
          </DropdownMenuItem>
        )}

        {isAdmin && onDuplicate && (
          <DropdownMenuItem onClick={onDuplicate}>
            <Copy className="mr-2 h-4 w-4" /> Duplicate Course
          </DropdownMenuItem>
        )}

        {isAdmin && onChangeStatus && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <CheckCircle2 className="mr-2 h-4 w-4" /> Change Status
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => onChangeStatus("published")}>
                <CheckCircle2 className="mr-2 h-4 w-4" /> Publish
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onChangeStatus("draft")}>
                <EyeOff className="mr-2 h-4 w-4" /> Unpublish
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onChangeStatus("archived")}>
                <Archive className="mr-2 h-4 w-4" /> Archive
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}

        {isAdmin && onAssignInstructor && (
          <DropdownMenuItem onClick={onAssignInstructor}>
            <UserPlus className="mr-2 h-4 w-4" /> Assign Instructor
          </DropdownMenuItem>
        )}

        {!isAdmin && onSubmitForReview && status === "draft" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onSubmitForReview}>
              <CheckCircle2 className="mr-2 h-4 w-4" /> Submit for Review
            </DropdownMenuItem>
          </>
        )}

        {isAdmin && onDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" /> Delete Course
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default CourseActionsMenu;
