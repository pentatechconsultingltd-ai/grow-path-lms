import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import PricingTiers from "./PricingTiers";
import { AudienceConfig } from "@/data/businessPlans";

interface BusinessAudiencePageProps {
  audience: AudienceConfig;
}

const BusinessAudiencePage = ({ audience }: BusinessAudiencePageProps) => {
  const Icon = audience.icon;
  return (
    <div>
      {/* Hero */}
      <section className="gradient-dark py-16 md:py-20">
        <div className="container">
          <div className="mx-auto max-w-3xl text-center text-primary-foreground">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
              <Icon className="h-7 w-7" />
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground/70">
              {audience.heroEyebrow}
            </p>
            <h1 className="mt-3 text-3xl font-bold md:text-5xl">{audience.label}</h1>
            <p className="mt-4 text-base text-primary-foreground/80 md:text-lg">{audience.description}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-full px-6" asChild>
                <Link to="/signup">
                  Get started <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="rounded-full border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
                asChild
              >
                <Link to="/#contact">Talk to sales</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="py-14 md:py-16">
        <div className="container">
          <div className="grid gap-5 md:grid-cols-3">
            {audience.highlights.map((h) => (
              <div key={h.title} className="rounded-2xl border bg-card p-6">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CheckCircle className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold">{h.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{h.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="bg-muted/40 py-16 md:py-20">
        <div className="container">
          <div className="mb-10 text-center">
            <p className="section-label mb-2">Plans & Pricing</p>
            <h2 className="text-3xl font-bold md:text-4xl">Pick the plan that fits</h2>
            <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-sm">
              Start free, upgrade when you grow. All plans include core course tools and certificates.
            </p>
          </div>
          <div className="mx-auto max-w-5xl">
            <PricingTiers tiers={audience.tiers} />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 md:py-16">
        <div className="container">
          <div className="relative overflow-hidden rounded-2xl gradient-hero p-10 text-center md:p-14">
            <div className="absolute inset-0 opacity-10">
              <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-accent blur-3xl" />
            </div>
            <div className="relative z-10">
              <h2 className="text-2xl font-bold text-primary-foreground md:text-3xl">
                Not sure which plan? We'll help you choose.
              </h2>
              <Button
                size="lg"
                variant="outline"
                className="mt-6 border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
                asChild
              >
                <Link to="/#contact">Contact our team <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default BusinessAudiencePage;
