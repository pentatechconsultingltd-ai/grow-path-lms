import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import PricingTiers from "./PricingTiers";
import { audienceList, AudienceKey } from "@/data/businessPlans";
import { useBusinessPlans } from "@/hooks/useBusinessPlans";

const HomePlansSection = () => {
  const [active, setActive] = useState<AudienceKey>("institutions");
  const current = audienceList.find((a) => a.key === active)!;
  const Icon = current.icon;
  const { plansByAudience } = useBusinessPlans();
  const tiers = plansByAudience[active] ?? current.tiers;

  return (
    <section id="plans" className="py-16 md:py-20">
      <div className="container">
        <div className="mb-8 text-center">
          <p className="section-label mb-2">Plans for every audience</p>
          <h2 className="text-3xl font-bold md:text-4xl">Choose your path</h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-sm">
            Whether you run a campus, NGO, company or learn solo — we have a plan that fits.
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-8 flex flex-wrap justify-center gap-2">
          {audienceList.map((a) => {
            const TabIcon = a.icon;
            const isActive = a.key === active;
            return (
              <button
                key={a.key}
                onClick={() => setActive(a.key)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-card text-foreground/70 hover:border-primary/30 hover:text-foreground"
                }`}
              >
                <TabIcon className="h-4 w-4" />
                {a.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Audience summary */}
        <div className="mx-auto mb-8 max-w-3xl rounded-2xl border bg-card p-5 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-foreground">
            <Icon className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold">{current.label}</p>
          <p className="mt-1 text-sm text-muted-foreground">{current.description}</p>
        </div>

        {/* Tiers */}
        <div className="mx-auto max-w-5xl">
          <PricingTiers tiers={current.tiers} />
        </div>

        <div className="mt-10 text-center">
          <Button variant="outline" size="lg" asChild>
            <Link to={current.path}>
              See full {current.shortLabel} plan <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default HomePlansSection;
