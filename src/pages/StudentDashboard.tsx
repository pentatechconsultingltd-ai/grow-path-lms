import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Award, Clock, TrendingUp } from "lucide-react";
import { studentProgress } from "@/data/mockData";

const quickStats = [
  { icon: BookOpen, label: "Enrolled", value: "3", color: "text-primary" },
  { icon: TrendingUp, label: "In Progress", value: "2", color: "text-info" },
  { icon: Award, label: "Completed", value: "1", color: "text-success" },
  { icon: Clock, label: "Hours Learned", value: "42", color: "text-accent" },
];

const StudentDashboard = () => (
  <div className="py-8 md:py-12">
    <div className="container">
      <div className="mb-8">
        <h1 className="text-2xl font-bold md:text-3xl">Welcome back! 👋</h1>
        <p className="mt-1 text-sm text-muted-foreground">Continue where you left off</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 mb-8">
        {quickStats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Continue Learning */}
      <h2 className="text-lg font-semibold mb-4">Continue Learning</h2>
      <div className="space-y-3 mb-8">
        {studentProgress.map((item) => (
          <Card key={item.courseId}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg gradient-hero">
                <BookOpen className="h-6 w-6 text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{item.courseName}</p>
                <div className="mt-1 flex items-center gap-3">
                  <Progress value={item.progress} className="h-1.5 flex-1" />
                  <span className="text-xs text-muted-foreground shrink-0">{item.progress}%</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{item.lastAccessed}</p>
              </div>
              <Button size="sm" variant="outline" asChild>
                <Link to={`/courses/${item.courseId}`}>Resume</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="text-center">
        <Button variant="outline" asChild>
          <Link to="/courses">Browse More Courses</Link>
        </Button>
      </div>
    </div>
  </div>
);

export default StudentDashboard;
