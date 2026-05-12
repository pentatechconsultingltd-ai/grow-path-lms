import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTenant } from "@/contexts/TenantContext";

const TenantAdminReports = () => {
  const { tenant } = useTenant();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground">Analytics scoped to {tenant?.name}.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Coming soon</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Detailed completion, engagement, and revenue reports for your workspace will appear here.
        </CardContent>
      </Card>
    </div>
  );
};

export default TenantAdminReports;
