import { CompletionTrendChart } from "./widgets/CompletionTrendChart";
import { DepartmentProgressChart } from "./widgets/DepartmentProgressChart";
import { ComplianceCountdown } from "./widgets/ComplianceCountdown";
import { Leaderboard } from "./widgets/Leaderboard";
import { QuickActionsPanel } from "./widgets/QuickActionsPanel";
import { LearningStreakStat } from "./widgets/LearningStreakStat";

type OrgType = "institution" | "corporate" | "ngo" | "individual";

export const OverviewWidgets = ({
  tenantId,
  orgType,
  basePath,
}: {
  tenantId: string;
  orgType: OrgType;
  basePath: string;
}) => {
  const showDept = orgType === "corporate" || orgType === "institution";
  const showCompliance = orgType === "corporate";

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <LearningStreakStat tenantId={tenantId} />
        <Leaderboard tenantId={tenantId} />
        <QuickActionsPanel tenantId={tenantId} basePath={basePath} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <CompletionTrendChart tenantId={tenantId} />
        {showDept && <DepartmentProgressChart tenantId={tenantId} />}
        {showCompliance && <ComplianceCountdown tenantId={tenantId} />}
      </div>
    </div>
  );
};
