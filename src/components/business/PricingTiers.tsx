import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlanTier } from "@/data/businessPlans";

interface PricingTiersProps {
  tiers: PlanTier[];
  compact?: boolean;
}

const PricingTiers = ({ tiers }: PricingTiersProps) => {
  return (
    <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-4">
      {tiers.map((tier) => (
        <div
          key={tier.name}
          className="relative flex flex-col rounded-2xl border border-white/5 bg-[#0b1120] p-6 text-slate-100 shadow-sm"
        >
          <h3 className="text-center text-base font-medium text-slate-200">{tier.name}</h3>

          <div className="mt-6 mb-6 text-center">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-4xl font-semibold tracking-tight text-white">
                {tier.price}
              </span>
              {tier.priceSuffix && (
                <span className="text-base text-slate-400">{tier.priceSuffix}</span>
              )}
            </div>
          </div>

          <ul className="mb-6 flex-1 space-y-3">
            {tier.features.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-slate-300">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={3} />
                <span>{f}</span>
              </li>
            ))}
          </ul>

          <Button
            asChild
            variant="outline"
            className="mt-auto border-white/10 bg-transparent text-slate-100 hover:bg-white/5 hover:text-white"
          >
            <Link to={tier.cta.to}>{tier.cta.label}</Link>
          </Button>
        </div>
      ))}
    </div>
  );
};

export default PricingTiers;
