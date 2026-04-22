import { Link } from "react-router-dom";
import { Users, Clock, ThumbsUp, Award, BarChart3, BookOpen } from "lucide-react";
import type { Course } from "@/data/mockData";

interface CourseCardProps {
  course: Course;
}

const levelColor: Record<string, string> = {
  Beginner: "bg-green-600",
  Intermediate: "bg-blue-600",
  Advanced: "bg-purple-700",
};

const CourseCard = ({ course }: CourseCardProps) => (
  <Link
    to={`/courses/${course.id}`}
    className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-lg"
  >
    {/* Level badge bar */}
    <div className={`flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white ${levelColor[course.level] || "bg-muted"}`}>
      <BarChart3 className="h-3 w-3" />
      {course.level} Level
    </div>

    {/* Thumbnail area */}
    <div className="relative aspect-[16/10] bg-gradient-to-br from-primary/10 via-muted to-accent/10 flex items-center justify-center overflow-hidden">
      {course.thumbnail ? (
        <img
          src={course.thumbnail}
          alt={course.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 px-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
            <BookOpen className="h-6 w-6" />
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground line-clamp-2">
            {course.category}
          </span>
        </div>
      )}
      {/* Certificate badge */}
      {course.hasCertificate && (
        <span className="absolute right-2 top-2 flex items-center gap-1 rounded bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
          <Award className="h-3 w-3" />
          Certificate
        </span>
      )}
    </div>

    {/* Content */}
    <div className="flex flex-1 flex-col p-4">
      <h3 className="mb-3 text-sm font-semibold leading-snug line-clamp-2 group-hover:text-primary transition-colors min-h-[2.5rem]">
        {course.title}
      </h3>

      {/* Likes */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
        <ThumbsUp className="h-3.5 w-3.5" />
        <span>{(course.likes || 0).toLocaleString()} liked this course</span>
      </div>

      {/* Duration & Learners */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {course.duration}
        </span>
        <span className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5" />
          {course.students.toLocaleString()} learners
        </span>
      </div>

      {/* More Info button */}
      <div className="mt-4 pt-3 border-t border-border">
        <span className="inline-block rounded border border-border px-4 py-1.5 text-xs font-medium text-foreground transition-colors group-hover:border-primary group-hover:text-primary">
          More Info
        </span>
      </div>
    </div>
  </Link>
);

export default CourseCard;
