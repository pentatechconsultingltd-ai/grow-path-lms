import { Navigate } from "react-router-dom";
import { LiveClassesPage } from "@/features/live-classes/LiveClassesPage";
import { useCorporate } from "../context";
import { Card } from "@/components/ui/card";
import { Video } from "@/components/icons";

export default function CorporateLiveClasses() {
  const { tenant, loading } = useCorporate();
  if (loading) return null;
  if (!tenant) return null;
  if (!tenant.feature_flags?.live_classes) return <Navigate to="/corporate/overview" replace />;

  const emptyHelp = (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <div className="rounded-md bg-primary/10 p-2 text-primary"><Video className="h-5 w-5" /></div>
        <div className="space-y-2">
          <p className="font-medium">No live sessions yet</p>
          <p className="text-sm text-muted-foreground">
            To create a live session, you need:
          </p>
          <ul className="ml-4 list-disc space-y-1 text-sm text-muted-foreground">
            <li>A Zoom or Google Meet link from your own account.</li>
            <li>A date and time in Kenya time (EAT).</li>
            <li>Trainees or a cohort to assign.</li>
          </ul>
          <p className="text-sm text-muted-foreground">Click <span className="font-medium text-foreground">New session</span> to get started.</p>
        </div>
      </div>
    </Card>
  );

  return (
    <LiveClassesPage
      scope={{ tenantId: tenant.id, basePath: "/corporate", dashboardLabel: "Corporate", emptyHelp }}
    />
  );
}
