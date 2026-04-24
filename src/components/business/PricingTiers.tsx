import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlanTier } from "@/data/businessPlans";

interface PricingTiersProps {
  tiers: PlanTier[];
  compact?: boolean;
}

const PricingTiers = ({ tiers, compact = false }: PricingTiersProps) => {
  return (
    <div className={`grid gap-5 md:grid-cols-3 ${compact ? "" : "md:gap-6"}`}>
      {tiers.map((tier) => {
        const isHighlight = tier.highlight;
        return (
          <div
            key={tier.name}
            className={`relative flex flex-col rounded-2xl border bg-card p-6 transition-all ${
              isHighlight
                ? "border-accent shadow-lg ring-1 ring-accent/40"
                : "border-border hover:border-primary/30 hover:shadow-md"
            }`}
          >
            {isHighlight && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
                Recommended
              </span>
            )}
            <div className="mb-4">
              <h3 className="text-lg font-bold text-foreground">{tier.name}</h3>
              <div className="mt-2 flex items-baseline gap-1">
                <span className={`text-3xl font-bold ${isHighlight ? "text-accent" : "text-primary"}`}>
                  {tier.price}
                </span>
                {tier.priceSuffix && (
                  <span className="text-sm text-muted-foreground">{tier.priceSuffix}</span>
                )}
              </div>
            </div>

            <ul className="mb-6 flex-1 space-y-2.5">
              {tier.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-foreground/80">
                  <Check className={`mt-0.5 h-4 w-4 shrink-0 ${isHighlight ? "text-accent" : "text-primary"}`} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <Button
              asChild
              variant={isHighlight ? "default" : "outline"}
              className={isHighlight ? "bg-accent text-accent-foreground hover:bg-accent/90" : ""}
            >
              <Link to={tier.cta.to}>{tier.cta.label}</Link>
            </Button>
          </div>
        );
      })}
    </div>
  );
};

export default PricingTiers;
