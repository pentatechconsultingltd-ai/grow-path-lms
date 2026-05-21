import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthDialog } from "@/contexts/AuthDialogContext";
import {
  PlayCircle,
  CurrencyDollar,
  ChartLineUp,
  Lightning,
  Clock,
  GraduationCap,
  Users,
  CalendarCheck,
  MagnifyingGlass,
  Buildings,
  Handshake,
  UserCircle,
  Check,
} from "@phosphor-icons/react";
import { supabase } from "@/integrations/supabase/client";
import ctaGraduation from "@/assets/cta-graduation.png";
import webDevThumb from "@/assets/web-development-bootcamp.png";
import uiUxThumb from "@/assets/ui-ux-design-masterclass.png";
import dataSciThumb from "@/assets/data-science-python.png";
import DemoTypeSelectorDialog from "@/components/business/DemoTypeSelectorDialog";
import BookDemoDialog from "@/components/business/BookDemoDialog";
import type { DemoUserType } from "@/lib/demoRequests";

const POPULAR_COURSES = [
  {
    id: "1",
    title: "Complete Web Development Bootcamp",
    description: "Learn HTML, CSS, JavaScript, React, Node.js and build real-world projects from scratch.",
    instructor: "Sarah Kimani",
    category: "Development",
    thumbnail: webDevThumb,
    price: 2500,
  },
  {
    id: "2",
    title: "UI/UX Design Masterclass",
    description: "Master interface and experience design with Figma, prototyping, and design thinking.",
    instructor: "James Ochieng",
    category: "Design",
    thumbnail: uiUxThumb,
    price: 1800,
  },
  {
    id: "3",
    title: "Data Science with Python",
    description: "From Python basics to machine learning. Pandas, NumPy, Scikit-learn and real datasets.",
    instructor: "Amina Hassan",
    category: "Data Science",
    thumbnail: dataSciThumb,
    price: 3200,
  },
];

interface PlatformStats {
  courses: number;
  learners: number;
  instructors: number;
  tenants: number;
}

const PARTNER_LOGOS = ["FOR INSTITUTIONS", "NGOs", "CORPORATES", "INDIVIDUAL LEARNERS"];

const TABS = ["E-learning", "Instructors", "Live Classes"] as const;
type Tab = (typeof TABS)[number];

const OUTCOMES = [
  {
    icon: CurrencyDollar,
    metric: "NOK 4M",
    label: "Cost Savings",
    body: "For a large software and robotics company replacing legacy LMS spend.",
  },
  {
    icon: ChartLineUp,
    metric: "98%",
    label: "Completion Rates",
    body: "For organisations with strict compliance and onboarding deadlines.",
  },
  {
    icon: Lightning,
    metric: "12x",
    label: "Faster Course Creation",
    body: "For a large consultancy launching internal training in days, not months.",
  },
  {
    icon: Clock,
    metric: "98%",
    label: "Reduced Administration",
    body: "For a large Norwegian municipality automating cohort management.",
  },
];

const SOLUTIONS = [
  {
    icon: GraduationCap,
    title: "Onboarding & Compliance",
    body: "Ship structured onboarding paths with deadlines, certificates and automatic reminders to keep every cohort on track.",
  },
  {
    icon: Users,
    title: "Workforce Development",
    body: "Build career paths, run skills assessments and assign learning to entire departments in a few clicks.",
  },
  {
    icon: CalendarCheck,
    title: "Live & Blended Training",
    body: "Schedule live cohorts, take attendance, record sessions and follow up with on-demand content all in one place.",
  },
];

const Index = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openAuthDialog } = useAuthDialog();
  const [activeTab, setActiveTab] = useState<Tab>("E-learning");
  const [stats, setStats] = useState<PlatformStats>({ courses: 0, learners: 0, instructors: 0, tenants: 0 });
  const [demoSelectorOpen, setDemoSelectorOpen] = useState(false);
  const [demoDialogType, setDemoDialogType] = useState<DemoUserType | null>(null);

  useEffect(() => {
    (async () => {
      const [{ count: courseCount }, { count: instructorCount }, { count: tenantCount }, { data: allCourses }] =
        await Promise.all([
          supabase.from("courses").select("id", { count: "exact", head: true }).eq("is_published", true),
          supabase.from("profiles").select("user_id", { count: "exact", head: true }),
          supabase.from("tenants").select("id", { count: "exact", head: true }),
          supabase.from("courses").select("students_count").eq("is_published", true),
        ]);
      const totalLearners = (allCourses || []).reduce((acc, c: any) => acc + (c.students_count || 0), 0);
      setStats({
        courses: courseCount || 0,
        learners: totalLearners,
        instructors: instructorCount || 0,
        tenants: tenantCount || 0,
      });
    })();
  }, []);

  const handlePrimaryCTA = () => {
    if (user) navigate("/dashboard");
    else openAuthDialog("signup");
  };

  return (
    <div className="bg-white">
      {/* SECTION 1. HERO */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-[1120px] items-center gap-16 px-6 py-16 md:py-24 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C896]">
              All-in-one learning platform
            </p>
            <h1 className="text-[32px] font-bold leading-[1.15] text-[#111827] md:text-[42px]">
              A complete learning platform.
              <br />
              Setting a new standard for efficient workforce training.
            </h1>
            <p className="mt-4 max-w-[520px] text-[17px] leading-[1.7] text-[#6B7280]">
              From onboarding and compliance training to employee development, LearnHub uses AI and automation to cut time
              and costs by up to 90%, while boosting completion rates and engagement across your organisation.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => setDemoSelectorOpen(true)}
                className="rounded-md bg-[#00C896] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00B085]"
              >
                Book a demo
              </button>
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 rounded-md border-[1.5px] border-[#E5E7EB] px-6 py-3 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F9FAFB]"
              >
                <PlayCircle weight="regular" className="h-4 w-4" /> Try for free
              </Link>
            </div>
          </div>

          {/* Floating product card, mock catalog UI */}
          <div
            className="relative rounded-xl border border-[#1E2E28] bg-[#111C18] p-5"
            style={{ boxShadow: "0 24px 48px rgba(0,0,0,0.15)" }}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
              </div>
              <div className="flex items-center gap-2 rounded-md bg-[#080D0B] px-3 py-1.5 text-xs text-[#9CA3AF]">
                <MagnifyingGlass weight="regular" className="h-3 w-3" /> learnhub.app/courses
              </div>
              <div className="h-6 w-6 rounded-full bg-[#00C896]/20" />
            </div>

            <div className="mb-4 flex items-center gap-2">
              {["All", "Cloud", "Data", "Design", "Business"].map((tag, i) => (
                <span
                  key={tag}
                  className={`rounded-md px-3 py-1 text-[11px] font-semibold ${
                    i === 0 ? "bg-[#00C896] text-white" : "bg-[#0c1815] text-[#9CA3AF]"
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { title: "AWS CloudFormation", tag: "Cloud", color: "from-[#0c4a3e] to-[#0a2e26]" },
                { title: "Product Design 101", tag: "Design", color: "from-[#1e3a5f] to-[#0c1f33]" },
                { title: "Data Analytics", tag: "Data", color: "from-[#3d2a5c] to-[#1a1230]" },
                { title: "Business Strategy", tag: "Business", color: "from-[#0c4a3e] to-[#0a2e26]" },
              ].map((c) => (
                <div key={c.title} className="overflow-hidden rounded-md border border-[#1E2E28] bg-[#0c1815]">
                  <div className={`relative h-20 bg-gradient-to-br ${c.color}`}>
                    <span className="absolute left-2 top-2 rounded bg-black/50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#00C896]">
                      {c.tag}
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-semibold text-[#F9FAFB]">{c.title}</p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-[#6B7280]">
                      <span>Beginner</span>
                      <span className="text-[#00C896]">Free</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-md bg-[#0c1815] p-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00C896]/15 text-xs font-bold text-[#00C896]">
                  A
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#F9FAFB]">Anthony N.</p>
                  <p className="text-[10px] text-[#6B7280]">Continue learning</p>
                </div>
              </div>
              <button className="rounded-md bg-[#00C896] px-3 py-1.5 text-[10px] font-semibold text-white">
                Resume
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2. WHO WE TRAIN */}
      <section className="bg-white py-16 md:py-24 dark:bg-[#080D0B]">
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C896]">Who we train</p>
            <h2 className="mt-4 text-[28px] font-semibold text-[#111827] dark:text-white">
              Built for every kind of learner
            </h2>
            <p className="mx-auto mt-4 max-w-[560px] text-[15px] leading-[1.6] text-[#6B7280]">
              One platform. Four distinct training environments, each scoped, branded, and managed independently.
            </p>
          </div>

          <div
            className="mt-12 grid overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-[#E5E7EB] dark:border-[#262626] dark:bg-[#262626] grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
            style={{ gap: "1px" }}
          >
            {[
              {
                Icon: Buildings,
                label: "Corporate",
                tone: { bg: "bg-blue-50 dark:bg-blue-500/10", text: "text-blue-600 dark:text-blue-400" },
                title: "Workforce training at scale",
                desc: "Seat-based billing, dedicated subdomain, and HR-managed cohorts for compliance training that actually completes.",
              },
              {
                Icon: GraduationCap,
                label: "Institution",
                tone: { bg: "bg-gray-100 dark:bg-white/5", text: "text-gray-600 dark:text-gray-300" },
                title: "Universities, colleges and TVETs",
                desc: "Semester-based programmes mapped to your academic calendar, with department management and graded assignments.",
              },
              {
                Icon: Handshake,
                label: "NGO & community",
                tone: { bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400" },
                title: "Impact-driven learning",
                desc: "Donor-ready impact reporting baked in, with a branded Swahili-capable space funded by grants or freemium tiers.",
              },
              {
                Icon: UserCircle,
                label: "Individual",
                tone: { bg: "bg-amber-50 dark:bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
                title: "Self-paced subscription",
                desc: "Full course library on a monthly or annual plan, with certificates and a career pathway tracker as you progress.",
              },
            ].map((c) => (
              <div key={c.label} className="bg-white px-5 py-7 dark:bg-[#0F0F0F]" style={{ padding: "28px 20px" }}>
                <p className={`text-center text-[11px] font-semibold uppercase tracking-[0.1em] ${c.tone.text}`}>{c.label}</p>
                <h3 className="mt-2 text-center text-[16px] font-medium leading-snug text-[#111827] dark:text-white">{c.title}</h3>
                <p className="mt-3 text-[14px] leading-[1.6] text-[#6B7280]">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3. PRODUCT IN ACTION */}
      <section className="bg-white py-16 md:py-24">
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C896]">See LearnHub in action</p>
            <h2 className="mt-4 text-[26px] font-bold text-[#111827] md:text-[36px]">
              Experience a full workforce learning platform
            </h2>
            <p className="mx-auto mt-4 max-w-[560px] text-base leading-[1.7] text-[#6B7280]">
              From AI-assisted content authoring to live cohort delivery, see how teams use LearnHub to drive measurable
              outcomes every week.
            </p>
          </div>

          <div className="mt-10 flex justify-center gap-2">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`rounded-md px-5 py-2 text-sm font-semibold transition-colors ${
                  activeTab === t ? "bg-[#00C896] text-[#080D0B]" : "bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {activeTab === "Instructors" ? (
            <div
              className="mt-10 overflow-hidden rounded-xl border border-[#1E2E28] bg-[#080D0B]"
              style={{ boxShadow: "0 12px 32px rgba(8,13,11,0.12)" }}
            >
              <div className="grid md:grid-cols-[220px_1fr]">
                {/* Sidebar */}
                <aside className="border-r border-[#1E2E28] bg-[#0c1815] p-4">
                  <div className="mb-6 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#00C896] text-[#080D0B] font-bold">L</div>
                    <span className="text-sm font-semibold text-[#F9FAFB]">Instructor Hub</span>
                  </div>
                  <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">Main</p>
                  <nav className="space-y-1 text-sm">
                    {[
                      { label: "Dashboard", active: false },
                      { label: "My Courses", active: true },
                      { label: "Students", active: false },
                      { label: "Revenue", active: false },
                      { label: "Analytics", active: false },
                      { label: "Messages", active: false },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={`rounded-md px-3 py-2 ${item.active ? "bg-[#00C896]/15 text-[#00C896] font-semibold" : "text-[#9CA3AF]"}`}
                      >
                        {item.label}
                      </div>
                    ))}
                  </nav>
                </aside>

                {/* Main */}
                <div className="p-6">
                  <div className="mb-6 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-bold text-[#F9FAFB]">My Courses</h3>
                      <p className="mt-1 text-sm text-[#9CA3AF]">1 course assigned to you</p>
                    </div>
                    <button className="rounded-md bg-[#00C896] px-4 py-2 text-sm font-semibold text-[#080D0B] hover:bg-[#00B085]">
                      + Create Course
                    </button>
                  </div>

                  <div className="overflow-hidden rounded-lg border border-[#1E2E28]">
                    <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-4 border-b border-[#1E2E28] px-5 py-3 text-xs font-semibold text-[#9CA3AF]">
                      <span>Course</span>
                      <span>Category</span>
                      <span>Level</span>
                      <span>Students</span>
                      <span>Status</span>
                    </div>
                    <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr] items-center gap-4 px-5 py-4 text-sm text-[#F9FAFB]">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1E2E28] text-[11px] font-semibold text-[#00C896]">GE</div>
                        <span className="font-semibold">Generative AI for beginners</span>
                      </div>
                      <span className="text-[#9CA3AF]">Machine Learning</span>
                      <span className="text-[#9CA3AF]">Beginner</span>
                      <span className="text-[#9CA3AF]">0</span>
                      <span>
                        <span className="rounded-md border border-[#00C896]/40 px-2 py-0.5 text-xs font-semibold text-[#00C896]">Live</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === "Live Classes" ? (
            <div
              className="mt-10 overflow-hidden rounded-xl border border-[#1E2E28] bg-[#080D0B]"
              style={{ boxShadow: "0 12px 32px rgba(8,13,11,0.12)" }}
            >
              <div className="grid md:grid-cols-[220px_1fr]">
                {/* Sidebar */}
                <aside className="border-r border-[#1E2E28] bg-[#00C896] p-4">
                  <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-[#064E3B]">Workspace</p>
                  <nav className="space-y-1 text-sm">
                    {[
                      { label: "Overview", active: false },
                      { label: "Cohorts", active: false },
                      { label: "Trainees", active: false },
                      { label: "Users", active: false },
                      { label: "Courses", active: false },
                      { label: "Live Classes", active: true },
                      { label: "Reports", active: false },
                      { label: "Settings", active: false },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={`rounded-md px-3 py-2 ${item.active ? "bg-[#064E3B] text-white font-semibold" : "text-[#064E3B]"}`}
                      >
                        {item.label}
                      </div>
                    ))}
                  </nav>
                </aside>

                {/* Main */}
                <div className="p-6">
                  <div className="mb-6 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-bold text-[#F9FAFB]">Live Classes</h3>
                      <p className="mt-1 text-sm text-[#9CA3AF]">Schedule live sessions, assign trainees and track attendance.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="hidden rounded-md border border-[#1E2E28] sm:flex">
                        <span className="px-3 py-1.5 text-xs font-semibold text-[#F9FAFB] bg-[#1E2E28]">List</span>
                        <span className="px-3 py-1.5 text-xs font-semibold text-[#9CA3AF]">Week</span>
                      </div>
                      <button className="rounded-md bg-[#00C896] px-4 py-2 text-sm font-semibold text-[#080D0B] hover:bg-[#00B085]">
                        + New session
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-lg border border-[#1E2E28] px-5 py-5 text-sm text-[#9CA3AF]">
                      No upcoming sessions.
                    </div>
                    <div className="rounded-lg border border-[#1E2E28] px-5 py-5 text-sm text-[#9CA3AF]">
                      No past sessions.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="mt-10 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white"
              style={{ boxShadow: "0 12px 32px rgba(17,24,39,0.08)" }}
            >
              <div className="grid md:grid-cols-[220px_1fr]">
                <aside className="border-r border-[#E5E7EB] bg-[#F9FAFB] p-4">
                  <div className="mb-6 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#00C896] text-white font-bold">L</div>
                    <span className="text-sm font-semibold text-[#111827]">Admin Overview</span>
                  </div>
                  <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">Workspace</p>
                  <nav className="space-y-1 text-sm">
                    {[
                      { label: "Overview", active: true },
                      { label: "Cohorts", active: false },
                      { label: "Trainees", active: false },
                      { label: "Courses", active: false },
                      { label: "Reports", active: false },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={`rounded-md px-3 py-2 ${item.active ? "bg-[#00C896]/10 text-[#111827] font-semibold" : "text-[#6B7280]"}`}
                      >
                        {item.label}
                      </div>
                    ))}
                  </nav>
                </aside>

                <div className="p-6">
                  <div className="mb-6">
                    <h3 className="text-2xl font-bold text-[#111827]">Workforce overview</h3>
                    <p className="mt-1 text-sm text-[#6B7280]">Performance across all active cohorts this quarter.</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {[
                      { label: "Active learners", value: "1,284", delta: "+12%" },
                      { label: "Completion rate", value: "94%", delta: "+6%" },
                      { label: "Avg. score", value: "87", delta: "+3" },
                      { label: "Certificates", value: "412", delta: "+48" },
                    ].map((s) => (
                      <div key={s.label} className="rounded-lg border border-[#F3F4F6] bg-white p-4">
                        <p className="text-xs font-medium text-[#6B7280]">{s.label}</p>
                        <p className="mt-2 text-2xl font-bold text-[#111827]">{s.value}</p>
                        <p className="mt-1 text-xs font-semibold text-[#00C896]">{s.delta} vs last month</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 rounded-lg border border-[#F3F4F6] p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#111827]">Cohort progress</p>
                      <span className="text-xs text-[#6B7280]">Last 30 days</span>
                    </div>
                    <div className="space-y-3">
                      {[
                        { name: "Compliance 2026 · Ops", pct: 92 },
                        { name: "Sales onboarding · Q2", pct: 76 },
                        { name: "Leadership track · Mgrs", pct: 58 },
                      ].map((c) => (
                        <div key={c.name}>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="font-medium text-[#111827]">{c.name}</span>
                            <span className="text-[#6B7280]">{c.pct}%</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                            <div className="h-full rounded-full bg-[#00C896]" style={{ width: `${c.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4. POPULAR COURSES */}
      <section className="bg-[#F7F8F7] py-16 md:py-24">
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">Popular courses</p>
              <h2 className="mt-4 max-w-3xl text-[26px] font-bold leading-tight text-[#111827] md:text-[36px]">
                Most loved courses from our learners
              </h2>
            </div>
            <Link
              to="/courses"
              className="text-sm font-semibold text-[#111827] hover:text-[#00B085]"
            >
              See all courses →
            </Link>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {POPULAR_COURSES.map((c) => (
              <Link
                key={c.id}
                to={`/courses`}
                className="group overflow-hidden rounded-lg border border-[#F3F4F6] bg-white transition-all hover:border-[#00C896]/40 hover:shadow-md"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#F1F2F1]">
                  <img
                    src={c.thumbnail}
                    alt={c.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">{c.category}</p>
                  <h3 className="mt-3 text-[18px] font-semibold leading-snug text-[#111827]">{c.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#6B7280]">{c.description}</p>
                  <div className="mt-5 flex items-center justify-between text-xs text-[#6B7280]">
                    <span>{c.instructor}</span>
                    <span className="font-semibold text-[#111827]">KSh {c.price.toLocaleString()}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5. SOLUTIONS */}
      <section className="bg-[#080D0B] py-16 md:py-24">
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C896]">Solutions</p>
            <h2 className="mt-4 text-[26px] font-bold text-[#F9FAFB] md:text-[36px]">
              Solutions for all learning purposes
            </h2>
            <p className="mx-auto mt-4 max-w-[560px] text-base leading-[1.7] text-[#9CA3AF]">
              LearnHub has solutions for all your training needs, whether it's compliance training, onboarding or
              competency development.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {SOLUTIONS.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="rounded-[10px] border border-[#1E2E28] bg-[#111C18] p-7">
                  <Icon weight="regular" className="h-7 w-7 text-[#00C896]" />
                  <h3 className="mt-5 text-[18px] font-semibold text-[#F9FAFB]">{s.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-[#9CA3AF]">{s.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6. CTA BANNER */}
      <section id="contact" className="relative overflow-hidden bg-[#080D0B]">
        <img
          src={ctaGraduation}
          alt="Graduates celebrating"
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative mx-auto max-w-[1120px] px-6 py-16 text-center md:py-24">
          <h2 className="text-[28px] font-bold text-white md:text-[32px]">
            Ready to launch your branded learning platform?
          </h2>
          <p className="mx-auto mt-4 max-w-[560px] text-base leading-[1.7] text-white/80">
            Book a demo with our team or start a free tenant in minutes. No credit card needed.
          </p>
          <div className="mt-8">
            <button
              onClick={() => setDemoSelectorOpen(true)}
              className="rounded-md bg-[#080D0B] px-7 py-3 text-sm font-semibold text-[#00C896] transition-colors hover:bg-[#0c1815]"
            >
              Book a demo
            </button>
          </div>
        </div>
      </section>

      <DemoTypeSelectorDialog
        open={demoSelectorOpen}
        onOpenChange={setDemoSelectorOpen}
        onSelect={(type) => {
          setDemoSelectorOpen(false);
          setDemoDialogType(type);
        }}
      />
      {demoDialogType && (
        <BookDemoDialog
          open={!!demoDialogType}
          onOpenChange={(o) => !o && setDemoDialogType(null)}
          userType={demoDialogType}
        />
      )}
    </div>
  );
};

const formatLearners = (n: number) => {
  if (!n) return "300K+";
  if (n >= 1000) return `${Math.round(n / 1000)}K+`;
  return `${n}+`;
};

export default Index;
