import { Building2, HeartHandshake, Briefcase, User, LucideIcon } from "lucide-react";

export type AudienceKey = "institutions" | "ngos" | "corporates" | "individuals";

export interface PlanTier {
  name: "Freemium" | "Growth" | "Enterprise";
  price: string; // e.g. "KES 0", "KES 8,500", "Custom"
  priceSuffix?: string; // e.g. "/mo"
  highlight?: boolean;
  features: string[];
  cta: { label: string; to: string };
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
  highlights: { title: string; body: string }[];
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
    highlights: [
      { title: "Curriculum builder", body: "Modules, lessons, quizzes and capstones in minutes." },
      { title: "Verified certificates", body: "Branded, tamper-proof completion certificates." },
      { title: "Cohort analytics", body: "Track learner progress, retention and outcomes." },
    ],
    tiers: [
      {
        name: "Freemium",
        price: "KES 0",
        priceSuffix: "/mo",
        features: ["Up to 50 learners", "Basic course builder", "Email support", "Standard certificates"],
        cta: baseCta("institutions", "Freemium"),
      },
      {
        name: "Growth",
        price: "KES 8,500",
        priceSuffix: "/mo",
        highlight: true,
        features: ["Up to 500 learners", "Custom branding", "Analytics dashboard", "Priority email support"],
        cta: baseCta("institutions", "Growth"),
      },
      {
        name: "Enterprise",
        price: "Custom",
        features: ["Unlimited learners", "White-label domain", "SSO & SAML", "Dedicated success manager"],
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
    highlights: [
      { title: "Low-bandwidth ready", body: "Lightweight player works on 3G and offline-first sync." },
      { title: "Cohort programs", body: "Run scheduled trainings across regions and partners." },
      { title: "Impact reporting", body: "Export completion and outcome data for funders." },
    ],
    tiers: [
      {
        name: "Freemium",
        price: "KES 0",
        priceSuffix: "/mo",
        features: ["Up to 50 beneficiaries", "Core course builder", "Community support", "Basic reporting"],
        cta: baseCta("ngos", "Freemium"),
      },
      {
        name: "Growth",
        price: "KES 8,500",
        priceSuffix: "/mo",
        highlight: true,
        features: ["Up to 500 beneficiaries", "Custom branding", "Donor-ready reports", "Priority support"],
        cta: baseCta("ngos", "Growth"),
      },
      {
        name: "Enterprise",
        price: "Custom",
        features: ["Unlimited beneficiaries", "Multi-region rollout", "Custom integrations", "Dedicated partner lead"],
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
    highlights: [
      { title: "Role-based paths", body: "Curated tracks for engineering, ops, sales and leadership." },
      { title: "Manager dashboards", body: "Visibility into team progress and skills coverage." },
      { title: "Compliance ready", body: "Audit trails and verified completion records." },
    ],
    tiers: [
      {
        name: "Freemium",
        price: "KES 0",
        priceSuffix: "/mo",
        features: ["Up to 50 seats", "Curated catalog", "Email support", "Basic reporting"],
        cta: baseCta("corporates", "Freemium"),
      },
      {
        name: "Growth",
        price: "KES 8,500",
        priceSuffix: "/mo",
        highlight: true,
        features: ["Up to 500 seats", "Custom learning paths", "Manager dashboards", "Priority support"],
        cta: baseCta("corporates", "Growth"),
      },
      {
        name: "Enterprise",
        price: "Custom",
        features: ["Unlimited seats", "SSO + SCIM", "Custom content & integrations", "Dedicated CSM"],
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
    highlights: [
      { title: "Hands-on projects", body: "Build a portfolio while you learn." },
      { title: "Verified certificates", body: "Share completion proof on LinkedIn and CVs." },
      { title: "Mobile-first", body: "Learn from any device, even on the go." },
    ],
    tiers: [
      {
        name: "Freemium",
        price: "KES 0",
        priceSuffix: "/mo",
        features: ["Browse free courses", "Community discussions", "Limited project access", "Standard certificates"],
        cta: baseCta("individuals", "Freemium"),
      },
      {
        name: "Growth",
        price: "KES 8,500",
        priceSuffix: "/mo",
        highlight: true,
        features: ["Full course library", "All hands-on projects", "Verified certificates", "Priority support"],
        cta: baseCta("individuals", "Growth"),
      },
      {
        name: "Enterprise",
        price: "Custom",
        features: ["Team of friends or family", "Group progress view", "Bulk seat discount", "Dedicated onboarding"],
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
