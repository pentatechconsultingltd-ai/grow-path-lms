import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "@/components/icons";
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
    <section id="plans" className="bg-[#02040a] py-16 md:py-24 text-slate-100">
      <div className="container">
        <div className="mb-10">
          <h2 className="text-2xl font-semibold text-white md:text-3xl">Plans</h2>
        </div>

        {/* Tabs */}
        <div className="mb-8 flex flex-wrap gap-2">
          {audienceList.map((a) => {
            const isActive = a.key === active;
            return (
              <button
                key={a.key}
                onClick={() => setActive(a.key)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-all ${
                  isActive
                    ? "border-white/20 bg-white/10 text-white"
                    : "border-white/10 bg-transparent text-slate-400 hover:text-white"
                }`}
              >
                {a.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Tiers */}
        <PricingTiers tiers={tiers} />

        <div className="mt-10">
          <Button
            variant="outline"
            size="lg"
            asChild
            className="border-white/10 bg-transparent text-slate-100 hover:bg-white/5 hover:text-white"
          >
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
