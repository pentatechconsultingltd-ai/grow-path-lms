import {
  Building2,
  HeartHandshake,
  Briefcase,
  User,
  LucideIcon,
  GraduationCap,
  BookOpen,
  Award,
  BarChart3,
  Users,
  ShieldCheck,
  Globe2,
  WifiOff,
  Languages,
  HandHeart,
  Sparkles,
  Target,
  TrendingUp,
  Brain,
  Rocket,
  Trophy,
  PlayCircle,
  Layers,
  ClipboardCheck,
  MapPin,
  LineChart,
  Compass,
} from "lucide-react";

export type AudienceKey = "institutions" | "ngos" | "corporates" | "individuals";

export interface PlanTier {
  name: "Freemium" | "Growth" | "Enterprise";
  price: string;
  priceSuffix?: string;
  highlight?: boolean;
  features: string[];
  cta: { label: string; to: string };
}

export interface PainPoint {
  title: string;
  body: string;
  icon: LucideIcon;
}

export interface Solution {
  title: string;
  body: string;
  icon: LucideIcon;
}

export interface UseCase {
  title: string;
  body: string;
}

export interface Metric {
  value: string;
  label: string;
}

export interface Testimonial {
  quote: string;
  author: string;
  role: string;
}

export interface AudienceTheme {
  /** Tailwind class for hero gradient background */
  heroGradient: string;
  /** Tailwind class for accent text color */
  accentText: string;
  /** Tailwind class for accent background */
  accentBg: string;
  /** Tailwind class for soft accent background (10% tint) */
  accentSoft: string;
  /** Tailwind class for accent ring/border */
  accentRing: string;
  /** Tailwind class for primary CTA button background */
  ctaBg: string;
  /** Tailwind class for primary CTA button hover */
  ctaHover: string;
  /** Tailwind class for primary CTA text color */
  ctaText: string;
}

export interface AudienceConfig {
  key: AudienceKey;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  icon: LucideIcon;
  path: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubtext: string;
  heroCta: { label: string; to: string };
  heroSecondaryCta: { label: string; to: string };
  heroIllustrationIcons: LucideIcon[];
  highlights: { title: string; body: string }[];
  painPoints: PainPoint[];
  solutions: Solution[];
  useCases: UseCase[];
  metrics: Metric[];
  testimonials: Testimonial[];
  finalCtaTitle: string;
  finalCtaBody: string;
  finalCtaLabel: string;
  finalCtaTo: string;
  theme: AudienceTheme;
  tiers: PlanTier[];
}

const baseCta = (audience: AudienceKey, tier: string): { label: string; to: string } => {
  if (tier === "Enterprise") return { label: "Talk to sales", to: "/#contact" };
  if (tier === "Freemium") return { label: "Get started free", to: "/signup" };
  return { label: "Start Growth plan", to: "/signup" };
};

export const audiences: Record<AudienceKey, AudienceConfig> = {
  institutions: {
    key: "institutions",
    label: "Institutions",
    shortLabel: "Institutions",
    tagline: "Universities, TVETs & colleges",
    description:
      "Equip your campus with a modern learning platform. Curriculum tools, certificates, and analytics — built for educators.",
    icon: Building2,
    path: "/business/institutions",
    heroEyebrow: "For Institutions",
    heroHeadline: "Modernize your campus learning experience",
    heroSubtext:
      "A complete digital learning platform for universities, TVETs and colleges. Manage curriculum, track student outcomes and issue verified certificates — all in one place.",
    heroCta: { label: "Request Demo", to: "/#contact" },
    heroSecondaryCta: { label: "Explore plans", to: "#plans" },
    heroIllustrationIcons: [GraduationCap, BookOpen, Award],
    highlights: [
      { title: "Curriculum builder", body: "Modules, lessons, quizzes and capstones in minutes." },
      { title: "Verified certificates", body: "Branded, tamper-proof completion certificates." },
      { title: "Cohort analytics", body: "Track learner progress, retention and outcomes." },
    ],
    painPoints: [
      {
        icon: Layers,
        title: "Fragmented tools",
        body: "Lecturers juggle PDFs, WhatsApp groups, spreadsheets and disconnected LMSs.",
      },
      {
        icon: ClipboardCheck,
        title: "Manual certification",
        body: "Issuing and verifying completion certificates is slow, costly and error-prone.",
      },
      {
        icon: BarChart3,
        title: "No visibility",
        body: "Faculty leaders struggle to see real-time progress, retention or outcomes.",
      },
      {
        icon: Globe2,
        title: "Slow digital shift",
        body: "Legacy systems make it hard to deliver hybrid and online programs at scale.",
      },
    ],
    solutions: [
      { icon: BookOpen, title: "Course management", body: "Build, version and publish curriculum with ease." },
      { icon: Users, title: "Student tracking", body: "Cohort dashboards with progress, grades and engagement." },
      { icon: Award, title: "Verified certificates", body: "Branded credentials with shareable verification links." },
      { icon: Rocket, title: "Digital transformation", body: "Roll out hybrid programs with white-label branding." },
      { icon: ShieldCheck, title: "SSO & compliance", body: "SAML, audit trails and role-based access for staff." },
      { icon: BarChart3, title: "Outcomes analytics", body: "Measure retention, completion and learner impact." },
    ],
    useCases: [
      { title: "Undergraduate programs", body: "Run blended degree modules with lectures, quizzes and capstones." },
      { title: "TVET certification", body: "Deliver competency-based training with practical assessments." },
      { title: "Continuing education", body: "Offer short courses and micro-credentials to alumni and professionals." },
    ],
    metrics: [
      { value: "92%", label: "Course completion rate" },
      { value: "4.7×", label: "Faster certificate issuance" },
      { value: "65%", label: "Less admin time" },
      { value: "120k+", label: "Learners supported" },
    ],
    testimonials: [
      {
        quote: "We moved three faculties online in one semester. Our staff finally have one place to manage everything.",
        author: "Dr. Achieng Otieno",
        role: "Dean of Studies, Nairobi Tech College",
      },
      {
        quote: "Verified certificates and dashboards alone saved us hundreds of admin hours.",
        author: "Prof. Daniel Mwangi",
        role: "Director of e-Learning",
      },
    ],
    finalCtaTitle: "Ready to modernize your institution?",
    finalCtaBody: "Book a guided walkthrough with our education team and see how it fits your programs.",
    finalCtaLabel: "Request Demo",
    finalCtaTo: "/#contact",
    theme: {
      heroGradient: "bg-primary",
      accentText: "text-blue-600",
      accentBg: "bg-blue-600",
      accentSoft: "bg-blue-50",
      accentRing: "ring-blue-200",
      ctaBg: "bg-blue-600",
      ctaHover: "hover:bg-blue-700",
      ctaText: "text-white",
    },
    tiers: [
      {
        name: "Freemium",
        price: "KES 0",
        priceSuffix: "/mo",
        features: ["Up to 50 learners", "Basic course builder", "Email support", "Standard certificates", "Course completion certificates"],
        cta: baseCta("institutions", "Freemium"),
      },
      {
        name: "Growth",
        price: "KES 8,500",
        priceSuffix: "/mo",
        highlight: true,
        features: ["Up to 500 learners", "Custom branding", "Analytics dashboard", "Priority email support", "Course completion certificates"],
        cta: baseCta("institutions", "Growth"),
      },
      {
        name: "Enterprise",
        price: "Custom",
        features: ["Unlimited learners", "White-label domain", "SSO & SAML", "Dedicated success manager", "Course completion certificates"],
        cta: baseCta("institutions", "Enterprise"),
      },
    ],
  },
  ngos: {
    key: "ngos",
    label: "NGOs",
    shortLabel: "NGOs",
    tagline: "Community & social impact",
    description:
      "Run training programs at scale. Distribute curriculum to field teams, partners and beneficiaries — even on low bandwidth.",
    icon: HeartHandshake,
    path: "/business/ngos",
    heroEyebrow: "For NGOs",
    heroHeadline: "Train communities. Measure real impact.",
    heroSubtext:
      "A learning platform built for community programs — works offline, supports multiple languages, and gives funders the impact data they need.",
    heroCta: { label: "Start a Program", to: "/signup" },
    heroSecondaryCta: { label: "Talk to our team", to: "/#contact" },
    heroIllustrationIcons: [HandHeart, Globe2, HeartHandshake],
    highlights: [
      { title: "Low-bandwidth ready", body: "Lightweight player works on 3G and offline-first sync." },
      { title: "Cohort programs", body: "Run scheduled trainings across regions and partners." },
      { title: "Impact reporting", body: "Export completion and outcome data for funders." },
    ],
    painPoints: [
      { icon: WifiOff, title: "Limited connectivity", body: "Field teams and beneficiaries often have unreliable internet." },
      { icon: Languages, title: "Language barriers", body: "Curriculum needs to reach learners in their own language." },
      { icon: BarChart3, title: "Hard to prove impact", body: "Funders ask for outcome data, but reporting is manual and slow." },
      { icon: MapPin, title: "Scattered programs", body: "Coordinating trainings across regions and partners is chaotic." },
    ],
    solutions: [
      { icon: WifiOff, title: "Offline learning", body: "Download lessons and sync progress when connected." },
      { icon: Languages, title: "Multilingual support", body: "Deliver the same program in multiple languages." },
      { icon: LineChart, title: "Impact tracking", body: "Dashboards for completion, outcomes and beneficiaries reached." },
      { icon: HandHeart, title: "Partner portals", body: "Give field partners scoped access to manage their cohorts." },
      { icon: ClipboardCheck, title: "Funder-ready reports", body: "Export branded reports for donors and grants." },
      { icon: Users, title: "Community cohorts", body: "Run group programs with discussion and peer support." },
    ],
    useCases: [
      { title: "Health worker training", body: "Roll out protocols and refreshers to community health workers." },
      { title: "Livelihood programs", body: "Skill beneficiaries in agriculture, finance or entrepreneurship." },
      { title: "Capacity building", body: "Train partner organizations and field teams across regions." },
    ],
    metrics: [
      { value: "85%", label: "Avg. program completion" },
      { value: "12+", label: "Languages supported" },
      { value: "300k", label: "Beneficiaries trained" },
      { value: "40+", label: "Partner organizations" },
    ],
    testimonials: [
      {
        quote: "Our field teams can finally train communities offline and we get the data back automatically.",
        author: "Wanjiru Kamau",
        role: "Programs Lead, Health for All NGO",
      },
      {
        quote: "We replaced three tools with one platform — and our funders love the impact reports.",
        author: "Samuel Otieno",
        role: "M&E Director, Rural Futures",
      },
    ],
    finalCtaTitle: "Launch your next training program with us",
    finalCtaBody: "From field teams to beneficiaries — reach more people with less overhead.",
    finalCtaLabel: "Start a Program",
    finalCtaTo: "/signup",
    theme: {
      heroGradient: "bg-primary",
      accentText: "text-emerald-600",
      accentBg: "bg-emerald-600",
      accentSoft: "bg-emerald-50",
      accentRing: "ring-emerald-200",
      ctaBg: "bg-emerald-600",
      ctaHover: "hover:bg-emerald-700",
      ctaText: "text-white",
    },
    tiers: [
      {
        name: "Freemium",
        price: "KES 0",
        priceSuffix: "/mo",
        features: ["Up to 50 beneficiaries", "Core course builder", "Community support", "Basic reporting", "Course completion certificates"],
        cta: baseCta("ngos", "Freemium"),
      },
      {
        name: "Growth",
        price: "KES 8,500",
        priceSuffix: "/mo",
        highlight: true,
        features: ["Up to 500 beneficiaries", "Custom branding", "Donor-ready reports", "Priority support", "Course completion certificates"],
        cta: baseCta("ngos", "Growth"),
      },
      {
        name: "Enterprise",
        price: "Custom",
        features: ["Unlimited beneficiaries", "Multi-region rollout", "Custom integrations", "Dedicated partner lead", "Course completion certificates"],
        cta: baseCta("ngos", "Enterprise"),
      },
    ],
  },
  corporates: {
    key: "corporates",
    label: "Corporates",
    shortLabel: "Corporates",
    tagline: "Seat-based team training",
    description:
      "Upskill teams with role-based learning paths. Onboard faster, certify compliance, and prove ROI with rich analytics.",
    icon: Briefcase,
    path: "/business/corporates",
    heroEyebrow: "For Corporates",
    heroHeadline: "Train smarter. Perform better.",
    heroSubtext:
      "Upskill your workforce with personalized learning paths, AI-powered recommendations and analytics that prove ROI to leadership.",
    heroCta: { label: "Book a Demo", to: "/#contact" },
    heroSecondaryCta: { label: "See pricing", to: "#plans" },
    heroIllustrationIcons: [Briefcase, BarChart3, Brain],
    highlights: [
      { title: "Role-based paths", body: "Curated tracks for engineering, ops, sales and leadership." },
      { title: "Manager dashboards", body: "Visibility into team progress and skills coverage." },
      { title: "Compliance ready", body: "Audit trails and verified completion records." },
    ],
    painPoints: [
      { icon: TrendingUp, title: "Slow onboarding", body: "New hires take weeks to ramp up without a structured path." },
      { icon: Target, title: "Skills gaps", body: "Leaders can't see which skills exist on the team — or what's missing." },
      { icon: BarChart3, title: "No proof of ROI", body: "L&D budgets are hard to justify without engagement and outcome data." },
      { icon: Compass, title: "One-size content", body: "Generic catalogs don't match real role and team needs." },
    ],
    solutions: [
      { icon: Rocket, title: "Onboarding journeys", body: "Day-1 to day-90 paths that get new hires productive fast." },
      { icon: Target, title: "Skill tracking", body: "Map skills per role and see coverage across teams." },
      { icon: BarChart3, title: "Engagement analytics", body: "Manager dashboards with progress, completion and engagement." },
      { icon: Brain, title: "AI recommendations", body: "Personalized course suggestions based on role and goals." },
      { icon: ShieldCheck, title: "Compliance training", body: "Auditable completion records for regulated programs." },
      { icon: Users, title: "Team learning", body: "Group cohorts, peer challenges and manager check-ins." },
    ],
    useCases: [
      { title: "New hire onboarding", body: "Standardize day-1 training across departments and offices." },
      { title: "Sales enablement", body: "Roll out product updates and certify reps quickly." },
      { title: "Leadership development", body: "Grow managers with curated executive tracks." },
    ],
    metrics: [
      { value: "3.2×", label: "Faster onboarding" },
      { value: "78%", label: "Avg. course engagement" },
      { value: "45%", label: "Lift in skill coverage" },
      { value: "10k+", label: "Employees trained" },
    ],
    testimonials: [
      {
        quote: "Onboarding went from 6 weeks to under 3. Our managers finally have visibility into team progress.",
        author: "Linda Mwende",
        role: "Head of People, Fintech Co.",
      },
      {
        quote: "The AI recommendations actually surface the right courses for each role. It just works.",
        author: "James Kariuki",
        role: "L&D Manager, Telco",
      },
    ],
    finalCtaTitle: "Build a high-performing team",
    finalCtaBody: "See how leading companies use our platform to onboard, upskill and retain top talent.",
    finalCtaLabel: "Book a Demo",
    finalCtaTo: "/#contact",
    theme: {
      heroGradient: "bg-primary",
      accentText: "text-amber-500",
      accentBg: "bg-amber-500",
      accentSoft: "bg-amber-50",
      accentRing: "ring-amber-200",
      ctaBg: "bg-amber-500",
      ctaHover: "hover:bg-amber-600",
      ctaText: "text-slate-900",
    },
    tiers: [
      {
        name: "Freemium",
        price: "KES 0",
        priceSuffix: "/mo",
        features: ["Up to 50 seats", "Curated catalog", "Email support", "Basic reporting", "Course completion certificates"],
        cta: baseCta("corporates", "Freemium"),
      },
      {
        name: "Growth",
        price: "KES 8,500",
        priceSuffix: "/mo",
        highlight: true,
        features: ["Up to 500 seats", "Custom learning paths", "Manager dashboards", "Priority support", "Course completion certificates"],
        cta: baseCta("corporates", "Growth"),
      },
      {
        name: "Enterprise",
        price: "Custom",
        features: ["Unlimited seats", "SSO + SCIM", "Custom content & integrations", "Dedicated CSM", "Course completion certificates"],
        cta: baseCta("corporates", "Enterprise"),
      },
    ],
  },
  individuals: {
    key: "individuals",
    label: "Individual Learners",
    shortLabel: "Individuals",
    tagline: "Personal subscriptions",
    description:
      "Learn at your own pace. Hands-on courses, projects and certificates that move your career forward.",
    icon: User,
    path: "/business/individuals",
    heroEyebrow: "For Individual Learners",
    heroHeadline: "Level up your skills. Own your career.",
    heroSubtext:
      "Self-paced courses, real-world projects and verified certificates — all designed to help you grow personally and professionally.",
    heroCta: { label: "Get Started", to: "/signup" },
    heroSecondaryCta: { label: "Browse courses", to: "/courses" },
    heroIllustrationIcons: [Sparkles, Trophy, PlayCircle],
    highlights: [
      { title: "Hands-on projects", body: "Build a portfolio while you learn." },
      { title: "Verified certificates", body: "Share completion proof on LinkedIn and CVs." },
      { title: "Mobile-first", body: "Learn from any device, even on the go." },
    ],
    painPoints: [
      { icon: Compass, title: "Lost in choices", body: "Too many courses, no clear path to your goal." },
      { icon: PlayCircle, title: "Passive videos", body: "Watching alone doesn't build real skills." },
      { icon: Award, title: "Certificates that don't matter", body: "Most completion badges aren't recognized." },
      { icon: TrendingUp, title: "No career lift", body: "Learning that doesn't translate into opportunities." },
    ],
    solutions: [
      { icon: Compass, title: "Personalized paths", body: "Roadmaps based on your goal — career switch, raise, side project." },
      { icon: Rocket, title: "Self-paced learning", body: "Learn on your schedule, pause and resume anywhere." },
      { icon: Layers, title: "Real projects", body: "Build a portfolio recruiters actually care about." },
      { icon: Award, title: "Verified certificates", body: "Shareable credentials with public verification links." },
      { icon: Users, title: "Community & mentors", body: "Discuss, get unstuck, and learn from peers." },
      { icon: Sparkles, title: "AI study buddy", body: "Get explanations, hints and quizzes on demand." },
    ],
    useCases: [
      { title: "Career switch", body: "Move into tech, design or product with a guided learning path." },
      { title: "Get promoted", body: "Build the leadership and craft skills to level up at work." },
      { title: "Personal projects", body: "Ship side projects with real, hands-on courses." },
    ],
    metrics: [
      { value: "200k+", label: "Active learners" },
      { value: "4.8★", label: "Average course rating" },
      { value: "73%", label: "Report a career win" },
      { value: "1,200+", label: "Hands-on projects" },
    ],
    testimonials: [
      {
        quote: "I went from spreadsheets to a junior data role in 6 months. The projects made the difference.",
        author: "Aisha N.",
        role: "Junior Data Analyst",
      },
      {
        quote: "I love that I can learn on my commute and the certificates actually look great on LinkedIn.",
        author: "Brian O.",
        role: "Product Designer",
      },
    ],
    finalCtaTitle: "Your next chapter starts today",
    finalCtaBody: "Join thousands of learners building real skills, real projects and real careers.",
    finalCtaLabel: "Get Started",
    finalCtaTo: "/signup",
    theme: {
      heroGradient: "bg-primary",
      accentText: "text-purple-600",
      accentBg: "bg-purple-600",
      accentSoft: "bg-purple-50",
      accentRing: "ring-purple-200",
      ctaBg: "bg-purple-600",
      ctaHover: "hover:bg-purple-700",
      ctaText: "text-white",
    },
    tiers: [
      {
        name: "Freemium",
        price: "KES 0",
        priceSuffix: "/mo",
        features: ["Browse free courses", "Community discussions", "Limited project access", "Standard certificates", "Course completion certificates"],
        cta: baseCta("individuals", "Freemium"),
      },
      {
        name: "Growth",
        price: "KES 8,500",
        priceSuffix: "/mo",
        highlight: true,
        features: ["Full course library", "All hands-on projects", "Verified certificates", "Priority support", "Course completion certificates"],
        cta: baseCta("individuals", "Growth"),
      },
      {
        name: "Enterprise",
        price: "Custom",
        features: ["Team of friends or family", "Group progress view", "Bulk seat discount", "Dedicated onboarding", "Course completion certificates"],
        cta: baseCta("individuals", "Enterprise"),
      },
    ],
  },
};

export const audienceList: AudienceConfig[] = [
  audiences.institutions,
  audiences.ngos,
  audiences.corporates,
  audiences.individuals,
];
