import { WorkspaceSection } from "../sections/WorkspaceSection";
import { PlanBillingSection } from "../sections/PlanBillingSection";
import { SecuritySection } from "../sections/SecuritySection";
import { useCorporate } from "../context";

const CorporateSettings = () => {
  const { tenant } = useCorporate();
  if (!tenant) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Workspace configuration, billing, and security for {tenant.name}.</p>
      </div>
      <WorkspaceSection />
      <PlanBillingSection />
      <SecuritySection />
    </div>
  );
};

export default CorporateSettings;
