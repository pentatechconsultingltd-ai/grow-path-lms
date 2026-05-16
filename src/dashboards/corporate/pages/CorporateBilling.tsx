import { PlanBillingSection } from "../sections/PlanBillingSection";
import { useCorporate } from "../context";

const CorporateBilling = () => {
  const { tenant } = useCorporate();
  if (!tenant) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Billing</h1>
        <p className="text-sm text-muted-foreground">Plan details, seat usage, and invoice history for {tenant.name}.</p>
      </div>
      <PlanBillingSection />
    </div>
  );
};

export default CorporateBilling;
