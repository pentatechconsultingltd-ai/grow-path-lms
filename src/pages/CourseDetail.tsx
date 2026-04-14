import { useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Star, Users, Clock, BookOpen, PlayCircle, CheckCircle, FileText } from "lucide-react";
import { courses } from "@/data/mockData";

const sampleLessons = [
  { id: 1, title: "Introduction to the Course", type: "video", duration: "12 min", completed: true },
  { id: 2, title: "Setting Up Your Environment", type: "video", duration: "18 min", completed: true },
  { id: 3, title: "Core Concepts Overview", type: "text", duration: "8 min", completed: false },
  { id: 4, title: "Hands-on Exercise 1", type: "video", duration: "25 min", completed: false },
  { id: 5, title: "Quiz: Module 1", type: "quiz", duration: "10 min", completed: false },
  { id: 6, title: "Advanced Patterns", type: "video", duration: "30 min", completed: false },
  { id: 7, title: "Project: Build Your First App", type: "video", duration: "45 min", completed: false },
  { id: 8, title: "Final Assessment", type: "quiz", duration: "15 min", completed: false },
];

const CourseDetail = () => {
  const { id } = useParams();
  const course = courses.find((c) => c.id === id);

  if (!course) {
    return (
      <div className="container py-16 text-center">
        <p className="text-lg text-muted-foreground">Course not found</p>
        <Button className="mt-4" asChild>
          <Link to="/courses">Browse Courses</Link>
        </Button>
      </div>
    );
  }

  const completedCount = sampleLessons.filter((l) => l.completed).length;
  const progressPct = Math.round((completedCount / sampleLessons.length) * 100);

  const getIcon = (type: string) => {
    if (type === "quiz") return <FileText className="h-4 w-4 text-accent" />;
    if (type === "text") return <BookOpen className="h-4 w-4 text-info" />;
    return <PlayCircle className="h-4 w-4 text-primary" />;
  };

  return (
    <div>
      {/* Header */}
      <div className="gradient-hero py-10 md:py-14">
        <div className="container">
          <div className="flex items-center gap-2 mb-4">
            <Badge variant="secondary">{course.category}</Badge>
            <Badge variant="outline" className="border-primary-foreground/30 text-primary-foreground">{course.level}</Badge>
          </div>
          <h1 className="text-2xl font-bold text-primary-foreground md:text-4xl max-w-2xl">
            {course.title}
          </h1>
          <p className="mt-3 text-sm text-primary-foreground/80 max-w-xl">
            {course.description}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-primary-foreground/70">
            <span className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-warning text-warning" /> {course.rating}
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-4 w-4" /> {course.students.toLocaleString()} students
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" /> {course.duration}
            </span>
            <span>by {course.instructor}</span>
          </div>
        </div>
      </div>

      <div className="container py-8 md:py-12">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Lessons */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-semibold">Course Content</h2>
                <span className="text-sm text-muted-foreground">{completedCount}/{sampleLessons.length} completed</span>
              </div>
              <Progress value={progressPct} className="h-2" />
            </div>

            <div className="space-y-2">
              {sampleLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className={`flex items-center gap-3 rounded-lg border p-4 transition-colors ${
                    lesson.completed ? "bg-muted/50" : "hover:bg-muted/30 cursor-pointer"
                  }`}
                >
                  {lesson.completed ? (
                    <CheckCircle className="h-5 w-5 shrink-0 text-success" />
                  ) : (
                    getIcon(lesson.type)
                  )}
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${lesson.completed ? "text-muted-foreground line-through" : ""}`}>
                      {lesson.title}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">{lesson.duration}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-20 rounded-lg border bg-card p-6 space-y-4">
              <div className="text-3xl font-bold">KES {course.price.toLocaleString()}</div>
              <Button className="w-full" size="lg">Enroll Now</Button>
              <Button variant="outline" className="w-full">Add to Wishlist</Button>
              <div className="space-y-3 border-t pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Lessons</span>
                  <span className="font-medium">{course.lessons}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-medium">{course.duration}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Level</span>
                  <span className="font-medium">{course.level}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Certificate</span>
                  <span className="font-medium text-success">Yes</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseDetail;
