import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthDialog } from "@/contexts/AuthDialogContext";
import {
  ArrowRight,
  Play,
  Calendar,
  Mail,
  CheckCircle,
  FileText,
  Users,
  Hand,
  LayoutGrid,
  Layers,
  ClipboardCheck,
  Award,
  MessageCircle,
  Star,
  Phone,
  GraduationCap,
  Building2,
  HeartHandshake,
  Briefcase,
  User,
  ArrowUpRight,
} from "lucide-react";
import CourseCard from "@/components/courses/CourseCard";
import HomePlansSection from "@/components/business/HomePlansSection";
import SearchBar from "@/components/search/SearchBar";
import { supabase } from "@/integrations/supabase/client";
import { PageLoading } from "@/components/ui/skeletons";
import heroStudent from "@/assets/landing-hero-student.png";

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

interface PlatformStats {
  courses: number;
  learners: number;
  instructors: number;
  tenants: number;
}

const features = [
  {
    icon: FileText,
    title: "Billing, Invoicing & Contracts",
    body: "Manage seats, subscriptions and tenant invoices in one place. Send branded contracts and track payments end-to-end.",
    tone: "primary",
  },
  {
    icon: Calendar,
    title: "Live Classes & Scheduling",
    body: "Schedule cohorts and live sessions across timezones. Trainees get email + WhatsApp invites with calendar attachments.",
    tone: "teal",
  },
  {
    icon: Users,
    title: "Trainee & Cohort Tracking",
    body: "Assign courses to entire cohorts, track progress, compliance deadlines and at-risk learners — automatically.",
    tone: "amber",
  },
];

const tools = [
  { icon: LayoutGrid, title: "Role-aware dashboards", body: "Admins, instructors and trainees each get a focused view — no clutter, no confusion." },
  { icon: Layers, title: "Cohorts & assignments", body: "Build cohorts, assign courses or full learning paths, set deadlines and watch progress in real time." },
  { icon: Hand, title: "Live class hand-raise", body: "Run live sessions with attendance, recordings and one-on-one breakout discussions." },
];

const audiences = [
  { icon: Building2, label: "Institutions", body: "Run academic calendars, departments and accreditation in one place.", to: "/business/institutions", tone: "primary" },
  { icon: Briefcase, label: "Corporates", body: "Compliance training, seat licensing and manager approvals.", to: "/business/corporates", tone: "teal" },
  { icon: HeartHandshake, label: "NGOs & Org", body: "Beneficiary-friendly labels, donor reporting and offline packs.", to: "/business/ngos", tone: "coral" },
  { icon: User, label: "Individuals", body: "Self-paced learning, certificates and a goal-based dashboard.", to: "/business/individuals", tone: "amber" },
];

const testimonials = [
  {
    name: "Gloria Rose",
    role: "L&D Lead, Safaricom",
    rating: 5,
    body: "GrowPath replaced three tools for us. Cohorts, live classes and certificates — all branded under our domain. Our trainees love it.",
  },
  {
    name: "Dr. Mwangi",
    role: "Strathmore University",
    rating: 5,
    body: "Department-level reporting and academic calendar integration finally gave us the visibility we needed across faculties.",
  },
  {
    name: "Aisha N.",
    role: "Programme Manager, NGO",
    rating: 5,
    body: "We onboarded 1,200 beneficiaries in a week. Offline packs and WhatsApp reminders made the difference.",
  },
];

interface NewsItem {
  id: string;
  tag: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
}

const fallbackNews: NewsItem[] = [
  { id: "f1", tag: "PRESS", slug: "pentatech-seed-round-east-africa", title: "PentaTech raises seed round to expand LMS across East Africa", excerpt: "The funding accelerates rollout of multi-tenant deployments to universities and corporates.", cover_image_url: null },
  { id: "f2", tag: "PRODUCT", slug: "live-classes-2-0", title: "Live Classes 2.0 — recordings, attendance & WhatsApp reminders", excerpt: "Hosts can now run weekly cohorts with auto-generated calendar invites and recordings.", cover_image_url: null },
  { id: "f3", tag: "STORY", slug: "corporate-compliance-case-study", title: "How a 5,000-seat corporate cut compliance time by 60%", excerpt: "A look at how seat licensing and compliance countdowns transformed their workflow.", cover_image_url: null },
];

const Index = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, userRole } = useAuth();
  const { openAuthDialog } = useAuthDialog();
  const [featuredCourses, setFeaturedCourses] = useState<FeaturedCourse[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [stats, setStats] = useState<PlatformStats>({ courses: 0, learners: 0, instructors: 0, tenants: 0 });
  const [news, setNews] = useState<NewsItem[]>(fallbackNews);

  const handleInstructorClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (authLoading) return;
    if (!user) {
      openAuthDialog("login");
      return;
    }
    navigate(userRole === "instructor" ? "/instructor/dashboard" : "/dashboard");
  };

  const handleTraineeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (authLoading) return;
    if (!user) {
      openAuthDialog("signup");
      return;
    }
    navigate("/trainee/dashboard");
  };

  useEffect(() => {
    const load = async () => {
      const [{ data: courses }, { count: instructorCount }, { count: tenantCount }] = await Promise.all([
        supabase
          .from("courses")
          .select("id, title, description, category, level, price, rating, students_count, thumbnail_url, instructor_id")
          .eq("is_published", true)
          .order("students_count", { ascending: false, nullsFirst: false })
          .limit(6),
        supabase.from("profiles").select("user_id", { count: "exact", head: true }),
        supabase.from("tenants").select("id", { count: "exact", head: true }),
      ]);

      let totalLearners = 0;
      const list: FeaturedCourse[] = [];
      if (courses && courses.length) {
        const instructorIds = Array.from(new Set(courses.map((c) => c.instructor_id)));
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", instructorIds);
        const nameMap: Record<string, string> = {};
        (profiles || []).forEach((p) => { if (p.user_id) nameMap[p.user_id] = p.full_name || "Instructor"; });
        courses.forEach((c) => {
          totalLearners += c.students_count || 0;
          list.push({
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
          });
        });
      }

      // Fetch sum of all students
      const { data: allCourses } = await supabase.from("courses").select("students_count").eq("is_published", true);
      const sumLearners = (allCourses || []).reduce((acc, c: any) => acc + (c.students_count || 0), 0);

      setFeaturedCourses(list);
      setStats({
        courses: (allCourses || []).length,
        learners: sumLearners || totalLearners,
        instructors: instructorCount || 0,
        tenants: tenantCount || 0,
      });
      setLoadingCourses(false);

      // News
      const { data: newsData } = await supabase
        .from("news_posts")
        .select("id, tag, title, slug, excerpt, cover_image_url")
        .eq("is_published", true)
        .order("sort_order")
        .limit(3);
      if (newsData && newsData.length) setNews(newsData as NewsItem[]);
    };
    load();
  }, []);

  const formatStat = (n: number) => {
    if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K+`;
    return `${n}+`;
  };

  return (
    <div className="overflow-hidden">
      {/* HERO — teal banner with curve */}
      <section className="relative bg-[hsl(var(--teal))] text-[hsl(var(--teal-foreground))]">
        {/* Decorative dots */}
        <div className="absolute right-12 top-24 hidden md:block">
          <div className="grid grid-cols-6 gap-1.5 opacity-40">
            {Array.from({ length: 30 }).map((_, i) => (
              <div key={i} className="h-1.5 w-1.5 rounded-full bg-white/60" />
            ))}
          </div>
        </div>

        <div className="container relative grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
          {/* Copy */}
          <div className="animate-fade-in">
            <h1 className="text-4xl font-bold leading-tight md:text-5xl lg:text-6xl">
              <span className="text-[hsl(var(--accent))]">Studying</span> Online is now{" "}
              <span className="block">much easier</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-white/90">
              GrowPath is a multi-tenant LMS built for African organisations — institutions, corporates, NGOs and individuals.
              Run cohorts, live classes, compliance and certificates under your own brand.
            </p>

            <div className="mt-6 max-w-md">
              <SearchBar placeholder="Search courses, cohorts, instructors..." />
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Button
                size="lg"
                asChild
                className="rounded-full bg-white px-7 text-[hsl(var(--teal))] hover:bg-white/90"
              >
                <Link to="/signup">Join for free</Link>
              </Button>

              <Link to="/courses" className="group flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[hsl(var(--teal))] shadow-lg transition-transform group-hover:scale-110">
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </span>
                <span className="text-sm font-semibold">Watch how it works</span>
              </Link>
            </div>
          </div>

          {/* Hero visual with floating cards */}
          <div className="relative mx-auto w-full max-w-md">
            <img
              src={heroStudent}
              alt="Student learning online with GrowPath"
              width={896}
              height={1024}
              className="relative z-10 mx-auto w-full max-w-sm drop-shadow-2xl"
            />

            {/* Floating: Assisted Students */}
            <div className="absolute left-0 top-12 z-20 flex items-center gap-3 rounded-2xl bg-white p-3 pr-5 shadow-xl text-foreground animate-fade-in">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-info/15 text-info">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-bold leading-tight">{formatStat(stats.learners || 65000)}</p>
                <p className="text-[11px] text-muted-foreground">Assisted Learners</p>
              </div>
            </div>

            {/* Floating: Congratulations */}
            <div className="absolute right-0 top-1/2 z-20 flex items-center gap-3 rounded-2xl bg-white p-3 pr-5 shadow-xl text-foreground animate-fade-in" style={{ animationDelay: "0.15s" }}>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[hsl(var(--coral))]/15 text-[hsl(var(--coral))]">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">Congratulations</p>
                <p className="text-[11px] text-muted-foreground">Your enrolment is complete</p>
              </div>
            </div>

            {/* Floating: Live class card */}
            <div className="absolute -bottom-4 left-2 z-20 w-60 rounded-2xl bg-white p-3 shadow-xl text-foreground animate-fade-in" style={{ animationDelay: "0.3s" }}>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[hsl(var(--brand-primary))]/15 text-[hsl(var(--brand-primary))] text-xs font-bold">
                  UX
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold leading-tight">User Experience Class</p>
                  <p className="text-[10px] text-muted-foreground">Today at 12.00 PM</p>
                </div>
              </div>
              <button className="mt-2 w-full rounded-full bg-[hsl(var(--coral))] py-1.5 text-xs font-semibold text-white">
                Join Now
              </button>
            </div>

            {/* Floating: small badge */}
            <div className="absolute right-2 top-2 z-20 flex h-12 w-12 items-center justify-center rounded-2xl bg-[hsl(var(--coral))] text-white shadow-xl">
              <Award className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Curved bottom */}
        <svg
          className="absolute -bottom-px left-0 h-12 w-full text-background md:h-20"
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
        >
          <path d="M0,80 C480,0 960,0 1440,80 L1440,80 L0,80 Z" fill="currentColor" />
        </svg>
      </section>

      {/* OUR SUCCESS — live stats from DB */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold md:text-4xl">Our Success</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
              Real numbers from our live platform — multi-tenant, multi-org and growing across Africa.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {[
              { value: stats.learners ? formatStat(stats.learners) : "65K+", label: "Learners enrolled" },
              { value: stats.courses ? `${stats.courses}+` : "14+", label: "Live courses" },
              { value: stats.instructors ? `${stats.instructors}+` : "3+", label: "Expert instructors" },
              { value: stats.tenants ? `${stats.tenants}+` : "3+", label: "Active organisations" },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-4xl font-bold text-[hsl(var(--teal))] md:text-5xl">{s.value}</p>
                <p className="mt-2 text-sm font-medium text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ALL-IN-ONE CLOUD SOFTWARE */}
      <section className="bg-muted/30 py-16 md:py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold md:text-4xl">
              All-In-One <span className="text-[hsl(var(--teal))]">Cloud LMS.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
              GrowPath combines every tool you need to run a successful training programme — from billing to live classes to certificates.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {features.map((f, i) => {
              const Icon = f.icon;
              const toneClass =
                f.tone === "teal"
                  ? "bg-[hsl(var(--teal))] text-white"
                  : f.tone === "amber"
                    ? "bg-info text-info-foreground"
                    : "bg-[hsl(var(--brand-primary))] text-white";
              return (
                <div
                  key={i}
                  className="relative rounded-2xl border bg-card p-6 pt-12 text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className={`absolute -top-7 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full shadow-lg ${toneClass}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-2 text-lg font-bold">{f.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground">{f.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* EXPLORE COURSE — live from DB */}
      <section className="bg-[hsl(210,80%,97%)] py-16 dark:bg-muted/40 md:py-20">
        <div className="container">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold md:text-4xl">Explore Courses</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Hand-picked courses from our top instructors and partner organisations.
              </p>
            </div>
            <Link to="/courses" className="inline-flex items-center gap-2 text-sm font-semibold text-[hsl(var(--teal))]">
              SEE ALL <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingCourses ? (
            <div className="flex justify-center py-12"><PageLoading /></div>
          ) : featuredCourses.length === 0 ? (
            <div className="rounded-2xl border bg-card py-12 text-center text-sm text-muted-foreground">
              No published courses yet — check back soon.
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredCourses.map((c) => <CourseCard key={c.id} course={c} />)}
            </div>
          )}
        </div>
      </section>

      {/* WHAT IS GROWPATH — For Instructors / For Trainees */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold md:text-4xl">
              What is <span className="text-[hsl(var(--teal))]">GrowPath?</span>
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground">
              A platform that lets instructors create cohorts, manage live classes, quizzes and certificates — while admins
              track progress and compliance across their entire organisation in one place.
            </p>
          </div>

          <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
            <Link to="/instructor/dashboard" onClick={handleInstructorClick} className="group relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lg">
              <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--brand-primary))] to-[hsl(var(--brand-primary-dark))]" />
              <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&q=80')] bg-cover bg-center opacity-40 transition-transform group-hover:scale-105" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                <p className="text-lg font-bold tracking-wide">FOR INSTRUCTORS</p>
                <span className="mt-4 rounded-full border-2 border-white/80 bg-transparent px-6 py-2 text-sm font-semibold transition-all group-hover:bg-white group-hover:text-[hsl(var(--brand-primary))]">
                  Start a class today
                </span>
              </div>
            </Link>

            <Link to="/trainee/dashboard" onClick={handleTraineeClick} className="group relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lg">
              <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--teal))] to-[hsl(162,70%,28%)]" />
              <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80')] bg-cover bg-center opacity-40 transition-transform group-hover:scale-105" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                <p className="text-lg font-bold tracking-wide">FOR TRAINEES</p>
                <span className="mt-4 rounded-full bg-white px-6 py-2 text-sm font-semibold text-[hsl(var(--teal))] shadow-md">
                  Welcome Trainer
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* EVERYTHING YOU CAN DO */}
      <section className="bg-muted/30 py-16 md:py-20">
        <div className="container">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div>
              <span className="inline-block h-3 w-3 rounded-full bg-[hsl(var(--teal))] mb-4" />
              <h2 className="text-3xl font-bold leading-tight md:text-4xl">
                Everything you can do in a physical classroom,{" "}
                <span className="text-[hsl(var(--teal))]">you can do with GrowPath</span>
              </h2>
              <p className="mt-4 text-muted-foreground">
                Schedule live sessions, take attendance, mark assignments, run quizzes, issue branded certificates and chat
                one-on-one — all in one secure cloud-based system, available on web and mobile.
              </p>
              <Link to="/courses" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[hsl(var(--teal))] underline-offset-4 hover:underline">
                Learn more <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="relative">
              <div className="absolute -left-3 -top-3 h-20 w-20 rounded-2xl border-4 border-[hsl(var(--teal))]" />
              <div className="absolute -bottom-3 -right-3 h-24 w-24 rounded-2xl border-4 border-[hsl(var(--brand-primary))]" />
              <div className="relative aspect-video overflow-hidden rounded-2xl bg-gradient-to-br from-[hsl(var(--brand-primary))] to-[hsl(var(--teal))] shadow-2xl">
                <div className="absolute inset-0 flex items-center justify-center">
                  <button className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[hsl(var(--brand-primary))] shadow-xl transition-transform hover:scale-110">
                    <Play className="ml-1 h-7 w-7 fill-current" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AUDIENCES — designed by role */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mb-10 text-center">
            <p className="section-label mb-2">Built for every team</p>
            <h2 className="text-3xl font-bold md:text-4xl">One platform, four lenses</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
              Each tenant type gets a dashboard tailored to their reality — from accreditation reporting to compliance countdowns.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {audiences.map((a) => {
              const Icon = a.icon;
              const accent =
                a.tone === "teal" ? "text-[hsl(var(--teal))] bg-[hsl(var(--teal))]/10"
                : a.tone === "amber" ? "text-info bg-info/10"
                : a.tone === "coral" ? "text-[hsl(var(--coral))] bg-[hsl(var(--coral))]/10"
                : "text-[hsl(var(--brand-primary))] bg-[hsl(var(--brand-primary))]/10";
              return (
                <Link
                  key={a.label}
                  to={a.to}
                  className="group flex flex-col rounded-2xl border bg-card p-6 transition-all hover:-translate-y-1 hover:border-[hsl(var(--teal))]/40 hover:shadow-lg"
                >
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${accent}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{a.label}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted-foreground">{a.body}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[hsl(var(--teal))]">
                    Explore <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CHOOSE YOUR PATH — Student / Instructor */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mb-10 text-center">
            <p className="section-label mb-2">Choose your path</p>
            <h2 className="text-3xl font-bold md:text-4xl">Are you here to learn or to teach?</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
              Pick the journey that fits you and get started in minutes.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Student card */}
            <div className="relative overflow-hidden rounded-3xl border bg-card p-8 transition hover:shadow-lg">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[hsl(var(--brand-primary-light))]">
                <GraduationCap className="h-7 w-7 text-[hsl(var(--brand-primary))]" />
              </div>
              <h3 className="text-2xl font-bold">I'm a Student</h3>
              <p className="mt-2 text-muted-foreground">
                Browse expert-led courses, enroll in minutes, track your progress, and earn verified certificates.
              </p>
              <ul className="mt-5 space-y-2 text-sm">
                {["Thousands of courses across categories", "Hands-on projects & quizzes", "Certificates you can share"].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-[hsl(var(--teal))]" /> {f}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild size="lg" className="rounded-full">
                  <Link to="/courses">Browse courses</Link>
                </Button>
                <Button size="lg" variant="outline" className="rounded-full" onClick={() => openAuthDialog("signup")}>
                  Sign up free
                </Button>
              </div>
            </div>

            {/* Instructor card */}
            <div className="relative overflow-hidden rounded-3xl border bg-card p-8 transition hover:shadow-lg">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[hsl(var(--teal))]/15">
                <Briefcase className="h-7 w-7 text-[hsl(var(--teal))]" />
              </div>
              <h3 className="text-2xl font-bold">I'm an Instructor</h3>
              <p className="mt-2 text-muted-foreground">
                Create courses, manage cohorts and learners, run live classes, and grow your teaching business.
              </p>
              <ul className="mt-5 space-y-2 text-sm">
                {["Powerful course & curriculum builder", "Cohorts, quizzes & live classes", "Get paid for your expertise"].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-[hsl(var(--teal))]" /> {f}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild size="lg" className="rounded-full bg-[hsl(var(--teal))] text-white hover:bg-[hsl(var(--teal))]/90">
                  <Link to="/signup?role=instructor">Become an instructor</Link>
                </Button>
                <Button size="lg" variant="outline" className="rounded-full" onClick={() => openAuthDialog("login")}>
                  Login
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PLANS */}
      <HomePlansSection />

      {/* TESTIMONIALS */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mb-10">
            <p className="section-label mb-2">Testimonial</p>
            <h2 className="text-3xl font-bold md:text-4xl">What they say</h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((t, i) => (
              <div key={i} className="relative rounded-2xl border bg-card p-6 shadow-sm">
                <div className="mb-3 flex gap-0.5 text-accent">
                  {Array.from({ length: t.rating }).map((_, k) => (
                    <Star key={k} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-foreground/80 italic">"{t.body}"</p>
                <div className="mt-5 flex items-center gap-3 border-t pt-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--brand-primary))]/15 text-sm font-bold text-[hsl(var(--brand-primary))]">
                    {t.name.split(" ").map((s) => s[0]).join("").slice(0, 2)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NEWS / RESOURCES */}
      <section id="news" className="bg-muted/30 py-16 md:py-20">
        <div className="container">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold md:text-4xl">Latest News & Resources</h2>
            <p className="mt-3 text-sm text-muted-foreground">See what's new at PentaTech and across the GrowPath community.</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {news.map((n) => (
              <article key={n.id} className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-1 hover:shadow-lg">
                {n.cover_image_url ? (
                  <img src={n.cover_image_url} alt={n.title} loading="lazy" className="aspect-video w-full object-cover" />
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-[hsl(var(--brand-primary))]/30 to-[hsl(var(--teal))]/30" />
                )}
                <div className="flex flex-1 flex-col p-5">
                  <span className="self-start rounded-full bg-[hsl(var(--teal))] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {n.tag}
                  </span>
                  <h3 className="mt-3 text-base font-bold leading-snug group-hover:text-[hsl(var(--teal))]">
                    <Link to={`/news/${n.slug}`}>{n.title}</Link>
                  </h3>
                  {n.excerpt && <p className="mt-2 flex-1 text-sm text-muted-foreground">{n.excerpt}</p>}
                  <Link to={`/news/${n.slug}`} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[hsl(var(--teal))] underline-offset-4 hover:underline">
                    Read more <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Button asChild variant="outline">
              <Link to="/news">View all news <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* CONTACT CTA */}
      <section id="contact" className="py-16 md:py-20">
        <div className="container">
          <div className="relative overflow-hidden rounded-3xl bg-[hsl(var(--teal))] p-10 text-center text-white md:p-16">
            <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute bottom-0 left-0 h-32 w-32 rounded-full bg-accent/30 blur-3xl" />
            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-[0.3em] opacity-80">Get in touch</p>
              <h2 className="mt-3 text-3xl font-bold md:text-4xl">Ready to launch your branded LMS?</h2>
              <p className="mx-auto mt-3 max-w-xl text-sm opacity-90">
                Book a demo, ask a question or start your free tenant — our team is on WhatsApp, email and the phone.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button size="lg" asChild className="rounded-full bg-white px-7 text-[hsl(var(--teal))] hover:bg-white/90">
                  <Link to="/signup">Start free</Link>
                </Button>
                <a
                  href="mailto:support@pentatech.com"
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold backdrop-blur hover:bg-white/10"
                >
                  <Mail className="h-4 w-4" /> support@pentatech.com
                </a>
                <a
                  href="https://wa.me/+254703857404"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[hsl(142,70%,45%)] px-5 py-2.5 text-sm font-semibold hover:opacity-90"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
                <a
                  href="tel:+254703857404"
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-semibold border border-white/30 hover:bg-white/20"
                >
                  <Phone className="h-4 w-4" /> 0703 857 404
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
