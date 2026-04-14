import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, BookOpen, DollarSign, TrendingUp, Plus, BarChart3 } from "lucide-react";
import { Link } from "react-router-dom";

const instructorStats = [
  { icon: BookOpen, label: "Courses", value: "5", trend: "+1 this month" },
  { icon: Users, label: "Students", value: "1,240", trend: "+120 this month" },
  { icon: DollarSign, label: "Revenue", value: "KES 185K", trend: "+22% growth" },
  { icon: TrendingUp, label: "Avg Rating", value: "4.7", trend: "⭐ Excellent" },
];

const instructorCourses = [
  { id: "1", title: "Complete Web Development Bootcamp", students: 450, revenue: "KES 62K", rating: 4.8 },
  { id: "2", title: "UI/UX Design Masterclass", students: 320, revenue: "KES 48K", rating: 4.7 },
  { id: "6", title: "Advanced React & TypeScript", students: 210, revenue: "KES 38K", rating: 4.8 },
];

const InstructorDashboard = () => (
  <div className="py-8 md:py-12">
    <div className="container">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Instructor Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage your courses and track performance</p>
        </div>
        <Button asChild>
          <Link to="/instructor/create-course">
            <Plus className="h-4 w-4 mr-1" /> Create Course
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 mb-8">
        {instructorStats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <stat.icon className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground">{stat.label}</span>
              </div>
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-success mt-1">{stat.trend}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Courses */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg">Your Courses</CardTitle>
          <Button variant="ghost" size="sm">
            <BarChart3 className="h-4 w-4 mr-1" /> Analytics
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {instructorCourses.map((course) => (
              <div key={course.id} className="flex items-center gap-4 rounded-lg border p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg gradient-hero">
                  <BookOpen className="h-5 w-5 text-primary-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{course.title}</p>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>{course.students} students</span>
                    <span>{course.revenue}</span>
                    <span>⭐ {course.rating}</span>
                  </div>
                </div>
                <Button size="sm" variant="outline">Manage</Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
);

export default InstructorDashboard;
