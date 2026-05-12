import { Link } from "react-router-dom";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Props {
  courseId: string;
  title: string;
  subtitle?: string | null;
  basePath: "/admin" | "/instructor";
}

const CourseNameLink = ({ courseId, title, subtitle, basePath }: Props) => {
  const to = `${basePath}/course/${courseId}/curriculum`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link to={to} className="group flex flex-col gap-0.5 min-h-[40px] justify-center">
          <span className="text-sm font-medium text-foreground group-hover:text-primary group-hover:underline underline-offset-2 transition-colors line-clamp-1">
            {title}
          </span>
          {subtitle && (
            <span className="text-xs text-muted-foreground line-clamp-1">{subtitle}</span>
          )}
        </Link>
      </TooltipTrigger>
      <TooltipContent>Open course builder</TooltipContent>
    </Tooltip>
  );
};

export default CourseNameLink;
