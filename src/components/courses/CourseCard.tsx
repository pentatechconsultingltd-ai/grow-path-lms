import { Link } from "react-router-dom";
import { Star, Users, BookOpen, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Course } from "@/data/mockData";

interface CourseCardProps {
  course: Course;
}

const CourseCard = ({ course }: CourseCardProps) => (
  <Link
    to={`/courses/${course.id}`}
    className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:shadow-xl hover:-translate-y-1"
  >
    {/* Thumbnail */}
    <div className="relative aspect-video gradient-hero flex items-center justify-center">
      <BookOpen className="h-10 w-10 text-primary-foreground/50" />
      {/* Duration badge */}
      <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
        <Clock className="h-3 w-3" />
        {course.duration}
      </div>
    </div>

    <div className="flex flex-1 flex-col p-5">
      {/* Level & Price row */}
      <div className="mb-3 flex items-center justify-between">
        <Badge variant="secondary" className="text-xs font-medium">
          {course.level}
        </Badge>
        <span className="text-lg font-bold text-primary">
          KES {course.price.toLocaleString()}
        </span>
      </div>

      {/* Title */}
      <h3 className="mb-3 font-bold leading-snug line-clamp-2 group-hover:text-primary transition-colors">
        {course.title}
      </h3>

      {/* Meta */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5" />
          {course.students.toLocaleString()} Students
        </span>
        <span className="flex items-center gap-1">
          <BookOpen className="h-3.5 w-3.5" />
          {course.lessons} Lesson
        </span>
      </div>

      {/* Instructor & Rating */}
      <div className="mt-4 flex items-center justify-between border-t pt-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
            {course.instructor.charAt(0)}
          </div>
          <span className="text-sm font-medium">{course.instructor}</span>
        </div>
        <div className="flex items-center gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${
                i < Math.floor(course.rating)
                  ? "fill-accent text-accent"
                  : "fill-muted text-muted"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  </Link>
);

export default CourseCard;
