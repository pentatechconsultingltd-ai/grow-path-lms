import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Quote, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import PricingTiers from "./PricingTiers";
import BookDemoButton from "./BookDemoButton";
import { AudienceConfig, AudienceKey } from "@/data/businessPlans";
import type { DemoUserType } from "@/lib/demoRequests";
import { cn } from "@/lib/utils";
import { useBusinessPlans } from "@/hooks/useBusinessPlans";

interface BusinessAudiencePageProps {
  audience: AudienceConfig;
}

const audienceToDemoType: Record<AudienceKey, DemoUserType> = {
  institutions: "institution",
  ngos: "ngo",
  corporates: "corporate",
  individuals: "individual",
};

const BusinessAudiencePage = ({ audience }: BusinessAudiencePageProps) => {
  const Icon = audience.icon;
  const t = audience.theme;
  const demoUserType = audienceToDemoType[audience.key];
  const { plansByAudience } = useBusinessPlans();
  const tiers = plansByAudience[audience.key] ?? audience.tiers;

  return (
    <div>
      {/* 1. HERO */}
      <section className={cn("relative overflow-hidden py-20 md:py-28", t.heroGradient)}>
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white blur-3xl" />
          <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-white blur-3xl" />
        </div>
        <div className="container relative">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="text-white">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur">
                <Icon className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-[0.2em]">{audience.heroEyebrow}</span>
              </div>
              <h1 className="text-4xl font-bold leading-tight md:text-5xl lg:text-6xl">{audience.heroHeadline}</h1>
              <p className="mt-5 text-base text-white/85 md:text-lg max-w-xl">{audience.heroSubtext}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <BookDemoButton
                  userType={demoUserType}
                  size="lg"
                  className={cn("rounded-full px-7 shadow-lg", t.ctaBg, t.ctaHover, t.ctaText)}
                  label={audience.heroCta.label}
                />
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  asChild
                >
                  <Link to={audience.heroSecondaryCta.to}>{audience.heroSecondaryCta.label}</Link>
                </Button>
              </div>
            </div>

            {/* Illustration cluster */}
            <div className="hidden lg:block">
              <div className="relative mx-auto h-[420px] w-full max-w-md">
                <div className="absolute inset-0 rounded-[2rem] bg-white/10 backdrop-blur border border-white/20" />
                <div className="absolute inset-6 grid grid-cols-2 gap-4">
                  {audience.heroIllustrationIcons.slice(0, 3).map((I, i) => (
                    <div
                      key={i}
                      className={cn(
                        "rounded-2xl bg-white/15 backdrop-blur border border-white/20 flex items-center justify-center text-white",
                        i === 0 && "row-span-2",
                      )}
                    >
                      <I className="h-16 w-16 md:h-20 md:w-20" strokeWidth={1.5} />
                    </div>
                  ))}
                </div>
                <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-2xl bg-white/20 backdrop-blur border border-white/30 flex items-center justify-center">
                  <Icon className="h-10 w-10 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PAIN POINTS */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mb-10 max-w-2xl">
            <p className={cn("text-xs font-bold uppercase tracking-[0.2em]", t.accentText)}>The Challenge</p>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">Sound familiar?</h2>
            <p className="mt-3 text-muted-foreground">
              The problems we hear from {audience.label.toLowerCase()} every day — and what we built to solve them.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {audience.painPoints.map((p) => {
              const PIcon = p.icon;
              return (
                <div
                  key={p.title}
                  className="group rounded-2xl border bg-card p-6 transition hover:shadow-md hover:-translate-y-0.5"
                >
                  <div className={cn("mb-4 flex h-11 w-11 items-center justify-center rounded-xl", t.accentSoft, t.accentText)}>
                    <PIcon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold">{p.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{p.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. SOLUTIONS / FEATURES */}
      <section className="bg-muted/40 py-16 md:py-20">
        <div className="container">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className={cn("text-xs font-bold uppercase tracking-[0.2em]", t.accentText)}>What you get</p>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">Everything in one platform</h2>
            <p className="mt-3 text-muted-foreground">
              Purpose-built tools designed for {audience.label.toLowerCase()}.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {audience.solutions.map((s) => {
              const SIcon = s.icon;
              return (
                <div key={s.title} className="rounded-2xl border bg-card p-6 transition hover:shadow-md">
                  <div className={cn("mb-4 flex h-12 w-12 items-center justify-center rounded-xl", t.accentBg)}>
                    <SIcon className={cn("h-6 w-6", t.ctaText)} />
                  </div>
                  <h3 className="text-base font-bold">{s.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{s.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. USE CASES */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className={cn("text-xs font-bold uppercase tracking-[0.2em]", t.accentText)}>Use cases</p>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">Built for real scenarios</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {audience.useCases.map((u, i) => (
              <div
                key={u.title}
                className={cn(
                  "relative rounded-2xl border bg-card p-7 overflow-hidden",
                  "before:absolute before:inset-x-0 before:top-0 before:h-1",
                  t.accentBg,
                  "before:bg-current",
                )}
              >
                <div className={cn("text-3xl font-bold mb-2", t.accentText)}>0{i + 1}</div>
                <h3 className="text-lg font-bold">{u.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{u.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. METRICS */}
      <section className={cn("py-16 md:py-20 text-white", t.heroGradient)}>
        <div className="container">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">By the numbers</p>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">Results that speak for themselves</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {audience.metrics.map((m) => (
              <div
                key={m.label}
                className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur p-6 text-center"
              >
                <div className="text-3xl font-bold md:text-4xl">{m.value}</div>
                <div className="mt-1.5 text-sm text-white/80">{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. TESTIMONIALS / TRUST */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className={cn("text-xs font-bold uppercase tracking-[0.2em]", t.accentText)}>Loved by teams</p>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">What our customers say</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {audience.testimonials.map((tt) => (
              <figure
                key={tt.author}
                className="relative rounded-2xl border bg-card p-7"
              >
                <Quote className={cn("absolute right-6 top-6 h-8 w-8 opacity-20", t.accentText)} />
                <div className={cn("flex gap-0.5 mb-3", t.accentText)}>
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <blockquote className="text-base md:text-lg leading-relaxed">"{tt.quote}"</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <div className={cn("h-10 w-10 rounded-full flex items-center justify-center font-bold", t.accentSoft, t.accentText)}>
                    {tt.author.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-bold">{tt.author}</div>
                    <div className="text-xs text-muted-foreground">{tt.role}</div>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 7. PLANS */}
      <section id="plans" className="bg-muted/40 py-16 md:py-20 scroll-mt-20">
        <div className="container">
          <div className="mb-10 text-center">
            <p className={cn("text-xs font-bold uppercase tracking-[0.2em]", t.accentText)}>Plans & Pricing</p>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">Pick the plan that fits</h2>
            <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-sm">
              Start free, upgrade when you grow. All plans include core course tools and certificates.
            </p>
          </div>
          <div className="mx-auto max-w-5xl">
            <PricingTiers tiers={tiers} />
          </div>
        </div>
      </section>

      {/* 8. FINAL CTA */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className={cn("relative overflow-hidden rounded-3xl p-10 text-center md:p-16", t.heroGradient)}>
            <div className="absolute inset-0 opacity-20 pointer-events-none">
              <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-white blur-3xl" />
              <div className="absolute left-0 bottom-0 h-64 w-64 rounded-full bg-white blur-3xl" />
            </div>
            <div className="relative z-10 mx-auto max-w-2xl text-white">
              <h2 className="text-3xl font-bold md:text-4xl">{audience.finalCtaTitle}</h2>
              <p className="mt-4 text-white/85">{audience.finalCtaBody}</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <BookDemoButton
                  userType={demoUserType}
                  size="lg"
                  className={cn("rounded-full px-8 shadow-lg", t.ctaBg, t.ctaHover, t.ctaText)}
                  label={audience.finalCtaLabel}
                />
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  asChild
                >
                  <Link to="/#contact">Talk to sales</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default BusinessAudiencePage;
