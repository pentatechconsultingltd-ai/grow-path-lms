import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, BookOpen, Users, Award, Globe, CheckCircle, Play, GraduationCap, Palette, BarChart3, Briefcase, Mail, Phone, MessageCircle } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import CourseCard from "@/components/courses/CourseCard";
import HomePlansSection from "@/components/business/HomePlansSection";
import { categories } from "@/data/mockData";
import { supabase } from "@/integrations/supabase/client";
import heroLearner from "@/assets/hero-learner.png";
import SearchBar from "@/components/search/SearchBar";

interface FeaturedCourse {
  id: string;
  title: string;
  description: string;
  instructor: string;
  category: string;
  thumbnail: string;
  price: number;
  rating: number;
  students: number;
  lessons: number;
  duration: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  likes: number;
  hasCertificate: boolean;
}

const stats = [
  { icon: GraduationCap, label: "Year of Experience", value: "25+" },
  { icon: BookOpen, label: "Class Completed", value: "6,500+" },
  { icon: Users, label: "Expert Instructors", value: "100+" },
  { icon: Award, label: "Students Enrolled", value: "6,561+" },
];

const categoryIcons: Record<string, React.ReactNode> = {
  dev: <BookOpen className="h-6 w-6" />,
  design: <Palette className="h-6 w-6" />,
  data: <BarChart3 className="h-6 w-6" />,
  finance: <Briefcase className="h-6 w-6" />,
};

const faqs = [
  {
    q: "How do I enroll in a course?",
    a: "Simply browse our course catalog, select the course you'd like to take, and click the 'Enroll' button. You'll need to create an account or sign in first.",
  },
  {
    q: "Can I access courses on mobile devices?",
    a: "Yes! LearnHub is fully optimized for mobile devices. You can learn on the go with our responsive design that works on any screen size, even on low bandwidth.",
  },
  {
    q: "Do I get a certificate after completing a course?",
    a: "Absolutely. Upon completing all lessons and passing the required quizzes, you'll receive a downloadable certificate of completion.",
  },
  {
    q: "How do instructors create courses?",
    a: "Instructors can sign up, access the instructor dashboard, and create courses with modules, video lessons, text content, downloadable files, and quizzes.",
  },
];

const Index = () => {
  const [featuredCourses, setFeaturedCourses] = useState<FeaturedCourse[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const topCategories = categories.slice(0, 4);

  useEffect(() => {
    const loadFeatured = async () => {
      const { data: courses } = await supabase
        .from("courses")
        .select("id, title, description, category, level, price, rating, students_count, thumbnail_url, instructor_id")
        .eq("is_published", true)
        .order("students_count", { ascending: false, nullsFirst: false })
        .limit(6);

      if (!courses) {
        setLoadingCourses(false);
        return;
      }

      const instructorIds = Array.from(new Set(courses.map((c) => c.instructor_id)));
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", instructorIds);

      const nameMap: Record<string, string> = {};
      (profiles || []).forEach((p) => {
        if (p.user_id) nameMap[p.user_id] = p.full_name || "Instructor";
      });

      setFeaturedCourses(
        courses.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description || "",
          instructor: nameMap[c.instructor_id] || "Instructor",
          category: c.category,
          thumbnail: c.thumbnail_url || "",
          price: Number(c.price) || 0,
          rating: Number(c.rating) || 0,
          students: c.students_count || 0,
          lessons: 0,
          duration: "",
          level: (c.level as "Beginner" | "Intermediate" | "Advanced") || "Beginner",
          likes: c.students_count || 0,
          hasCertificate: true,
        }))
      );
      setLoadingCourses(false);
    };
    loadFeatured();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-background py-16 md:py-24">
        {/* Decorative dots */}
        <div className="absolute left-8 top-16 grid grid-cols-5 gap-1.5 opacity-20">
          {Array.from({ length: 25 }).map((_, i) => (
            <div key={i} className="h-1.5 w-1.5 rounded-full bg-accent" />
          ))}
        </div>

        <div className="container">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div className="animate-fade-in">
              <p className="section-label mb-4">Online Learning Course</p>
              <h1 className="text-4xl font-bold leading-tight md:text-5xl lg:text-6xl">
                Learn What's Next.{" "}
                <span className="relative inline-block">
                  <span className="relative z-10 text-primary">Lead</span>
                  <span className="absolute bottom-1 left-0 h-3 w-full bg-accent/30 -z-0 rounded" />
                </span>{" "}
                Where It Matters
              </h1>
              <p className="mt-5 max-w-lg text-muted-foreground">
                Get unlimited access to expert-led courses, interactive lessons, code challenges, simulation-based assessments and master the tools and frameworks that will shape tomorrow's workplaces.
              </p>
              <div className="mt-6 max-w-lg">
                <SearchBar placeholder="Search 200+ courses..." />
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <Link to="/courses">
                    Start A Course <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to="/signup">About Us</Link>
                </Button>
              </div>
            </div>

            {/* Hero visual */}
            <div className="relative hidden md:block animate-fade-in" style={{ animationDelay: "0.2s" }}>
              <div className="relative mx-auto max-w-md">
                <div className="aspect-square overflow-hidden rounded-2xl shadow-2xl">
                  <img
                    src={heroLearner}
                    alt="Student learning online with laptop"
                    className="h-full w-full object-cover"
                    loading="eager"
                  />
                </div>
                {/* Floating card */}
                <div className="absolute -bottom-4 -left-8 rounded-xl border bg-card p-4 shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent">
                      <GraduationCap className="h-5 w-5 text-accent-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-bold">200+</p>
                      <p className="text-xs text-muted-foreground">Online Courses</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Bar */}
      <section className="border-y bg-card py-6">
        <div className="container">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {topCategories.map((cat) => (
              <Link
                key={cat.id}
                to={`/courses?category=${cat.id}`}
                className="flex items-center gap-3 rounded-xl border bg-background p-4 transition-all hover:shadow-md hover:border-primary/30 group"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  {categoryIcons[cat.id] || <BookOpen className="h-6 w-6" />}
                </div>
                <div>
                  <p className="text-sm font-semibold">{cat.name}</p>
                  <p className="text-xs text-muted-foreground">{cat.courseCount} Courses</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Courses Section */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mb-10 text-center">
            <p className="section-label mb-2">Our Courses</p>
            <h2 className="text-3xl font-bold md:text-4xl">LearnHub Courses</h2>
          </div>

          {/* Filter Tabs */}
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            <Button size="sm" className="rounded-full">All</Button>
            {["Development", "Design", "Data Science", "Finance"].map((tab) => (
              <Button key={tab} size="sm" variant="outline" className="rounded-full" asChild>
                <Link to={`/courses?category=${tab.toLowerCase()}`}>{tab}</Link>
              </Button>
            ))}
          </div>

          {loadingCourses ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : featuredCourses.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <p className="text-sm">No published courses yet. Check back soon!</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}

          <div className="mt-10 text-center">
            <Button variant="outline" size="lg" asChild>
              <Link to="/courses">
                View All Courses <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* About / Skills Section */}
      <section className="bg-muted/50 py-16 md:py-20">
        <div className="container">
          <div className="grid items-center gap-12 md:grid-cols-2">
            {/* Visual */}
            <div className="relative">
              <div className="aspect-square max-w-sm mx-auto rounded-2xl gradient-hero flex items-center justify-center shadow-xl">
                <div className="text-center text-primary-foreground">
                  <BookOpen className="mx-auto h-20 w-20 opacity-60" />
                </div>
              </div>
              {/* Decorative accent */}
              <div className="absolute -bottom-3 -right-3 h-24 w-24 rounded-xl bg-accent/20" />
            </div>

            {/* Content */}
            <div>
              <p className="section-label mb-2">About Us</p>
              <h2 className="text-3xl font-bold md:text-4xl">
                Learn New Skills To Go Ahead For Your Career
              </h2>
              <p className="mt-4 text-muted-foreground">
                Our platform provides flexible, high-quality learning experiences designed for students across Africa and beyond. Build skills that matter with expert-led courses.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4">
                {["Flexible Course Plan", "Educator Support", "Expert Mentors", "Lifetime Access"].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-primary" />
                    <span className="text-sm font-medium">{item}</span>
                  </div>
                ))}
              </div>
              <Button className="mt-8" size="lg" asChild>
                <Link to="/courses">
                  Know More <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Counter */}
      <section className="gradient-dark py-12 md:py-16">
        <div className="container">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((stat, i) => (
              <div key={stat.label} className="text-center text-primary-foreground">
                <stat.icon className="mx-auto mb-3 h-10 w-10 opacity-80" />
                <p className="text-3xl font-bold md:text-4xl">{stat.value}</p>
                <p className="mt-1 text-sm opacity-70">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="grid items-start gap-12 md:grid-cols-2">
            {/* Visual */}
            <div className="hidden md:block">
              <div className="aspect-[4/3] rounded-2xl gradient-warm flex items-center justify-center shadow-xl">
                <div className="text-center text-accent-foreground">
                  <GraduationCap className="mx-auto h-20 w-20 opacity-60" />
                  <p className="mt-2 text-lg font-bold opacity-70">Got Questions?</p>
                </div>
              </div>
            </div>

            {/* FAQ */}
            <div>
              <p className="section-label mb-2">FAQ</p>
              <h2 className="mb-6 text-3xl font-bold md:text-4xl">
                We Are Always Ensure Best Course For Your Learning
              </h2>
              <Accordion type="single" collapsible className="space-y-3">
                {faqs.map((faq, i) => (
                  <AccordionItem key={i} value={`faq-${i}`} className="rounded-lg border bg-card px-5">
                    <AccordionTrigger className="text-sm font-semibold hover:no-underline">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-12 md:py-16">
        <div className="container">
          <div className="relative overflow-hidden rounded-2xl gradient-hero p-10 text-center md:p-16">
            {/* Decorative pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-accent blur-3xl" />
              <div className="absolute bottom-0 left-0 h-48 w-48 rounded-full bg-primary-foreground blur-3xl" />
            </div>
            <div className="relative z-10">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground/70 mb-3">
                Online Class
              </p>
              <h2 className="text-2xl font-bold text-primary-foreground md:text-4xl">
                Expert Instructor Live Classes Here!
              </h2>
              <Button size="lg" variant="outline" className="mt-8 border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10" asChild>
                <Link to="/courses">
                  Join Courses <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Plans for every audience */}
      <HomePlansSection />

      {/* Contact Us */}
      <section id="contact" className="bg-muted/50 py-16 md:py-20">
        <div className="container">
          <div className="mb-10 text-center">
            <p className="section-label mb-2">Get In Touch</p>
            <h2 className="text-3xl font-bold md:text-4xl">Contact Us</h2>
            <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
              Have questions about our courses or need support? Reach out to our team — we're here to help.
            </p>
          </div>

          <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2">
            {/* Email Card */}
            <a
              href="mailto:support@pentatech.com"
              className="group flex items-start gap-4 rounded-xl border bg-card p-6 shadow-sm transition-all hover:shadow-md hover:border-primary/30"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <Mail className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Email Us</p>
                <p className="mt-1 truncate text-sm text-muted-foreground group-hover:text-primary transition-colors">
                  support@pentatech.com
                </p>
              </div>
            </a>

            {/* Phone Card */}
            <div className="flex items-start gap-4 rounded-xl border bg-card p-6 shadow-sm">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-foreground">
                <Phone className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Call or WhatsApp</p>
                <div className="mt-1 flex items-center gap-3">
                  <span className="text-sm text-muted-foreground">0703857404</span>
                  <div className="flex items-center gap-2">
                    <a
                      href="tel:+254703857404"
                      aria-label="Call us"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                    <a
                      href="https://wa.me/+254703857404"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Chat on WhatsApp"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(142,70%,45%)] text-white hover:opacity-90 transition-opacity"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
