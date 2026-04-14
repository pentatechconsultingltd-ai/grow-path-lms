import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, BookOpen, Users, Award, Globe } from "lucide-react";
import CourseCard from "@/components/courses/CourseCard";
import { courses, categories } from "@/data/mockData";

const stats = [
  { icon: BookOpen, label: "Courses", value: "200+" },
  { icon: Users, label: "Students", value: "50K+" },
  { icon: Award, label: "Certificates", value: "12K+" },
  { icon: Globe, label: "Countries", value: "30+" },
];

const Index = () => {
  const featuredCourses = courses.filter((c) => c.featured);

  return (
    <div>
      {/* Hero */}
      <section className="gradient-hero py-16 md:py-24">
        <div className="container">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold text-primary-foreground md:text-5xl leading-tight animate-fade-in">
              Learn Without Limits
            </h1>
            <p className="mt-4 text-base text-primary-foreground/80 md:text-lg animate-fade-in" style={{ animationDelay: "0.1s" }}>
              Access quality courses from expert instructors. Learn at your own pace, anywhere, anytime — even on low bandwidth.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 animate-fade-in" style={{ animationDelay: "0.2s" }}>
              <Button size="lg" variant="accent" asChild>
                <Link to="/courses">
                  Browse Courses <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10" asChild>
                <Link to="/signup">Start Teaching</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b bg-card py-8">
        <div className="container grid grid-cols-2 gap-6 md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <stat.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 md:py-16">
        <div className="container">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold md:text-3xl">Explore Categories</h2>
              <p className="mt-1 text-sm text-muted-foreground">Find the perfect course for your goals</p>
            </div>
            <Link to="/categories" className="hidden text-sm font-medium text-primary hover:underline md:block">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/courses?category=${cat.id}`}
                className="flex items-center gap-3 rounded-lg border bg-card p-4 transition-all hover:shadow-md hover:border-primary/30"
              >
                <span className="text-2xl">{cat.icon}</span>
                <div>
                  <p className="text-sm font-medium">{cat.name}</p>
                  <p className="text-xs text-muted-foreground">{cat.courseCount} courses</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="bg-muted/50 py-12 md:py-16">
        <div className="container">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold md:text-3xl">Featured Courses</h2>
              <p className="mt-1 text-sm text-muted-foreground">Top-rated by our community</p>
            </div>
            <Link to="/courses" className="hidden text-sm font-medium text-primary hover:underline md:block">
              View all →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 md:py-16">
        <div className="container">
          <div className="rounded-2xl gradient-warm p-8 text-center md:p-12">
            <h2 className="text-2xl font-bold text-accent-foreground md:text-3xl">
              Ready to Start Learning?
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-accent-foreground/80">
              Join thousands of students already building their future with LearnHub.
            </p>
            <Button size="lg" className="mt-6 bg-card text-foreground hover:bg-card/90" asChild>
              <Link to="/signup">Create Free Account</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
