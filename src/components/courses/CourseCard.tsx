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
    className="group flex flex-col overflow-hidden rounded-lg border bg-card transition-all hover:shadow-lg hover:-translate-y-0.5"
  >
    {/* Thumbnail placeholder */}
    <div className="aspect-video gradient-hero flex items-center justify-center">
      <BookOpen className="h-10 w-10 text-primary-foreground/60" />
    </div>
    
    <div className="flex flex-1 flex-col p-4">
      <div className="mb-2 flex items-center gap-2">
        <Badge variant="secondary" className="text-xs">
          {course.category}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {course.level}
        </Badge>
      </div>

      <h3 className="mb-1 font-semibold leading-snug line-clamp-2 group-hover:text-primary transition-colors">
        {course.title}
      </h3>

      <p className="mb-3 text-xs text-muted-foreground line-clamp-2">
        {course.description}
      </p>

      <p className="text-xs text-muted-foreground mb-3">
        by {course.instructor}
      </p>

      <div className="mt-auto flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Star className="h-3.5 w-3.5 fill-warning text-warning" />
          {course.rating}
        </span>
        <span className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5" />
          {course.students.toLocaleString()}
        </span>
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {course.duration}
        </span>
      </div>

      <div className="mt-3 border-t pt-3">
        <span className="text-lg font-bold">KES {course.price.toLocaleString()}</span>
      </div>
    </div>
  </Link>
);

export default CourseCard;
