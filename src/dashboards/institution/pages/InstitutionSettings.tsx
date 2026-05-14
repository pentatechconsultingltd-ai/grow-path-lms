import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useInstitution as useTenant } from "../context";
import { Badge } from "@/components/ui/badge";

const InstitutionSettings = () => {
  const { tenant } = useTenant();
  if (!tenant) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Workspace configuration.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Workspace</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span>{tenant.name}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Slug</span><span className="font-mono">{tenant.slug}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Plan</span><Badge variant="outline">{tenant.plan}</Badge></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Status</span><Badge>{tenant.status}</Badge></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Seat limit</span><span>{tenant.seat_limit}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Instructor limit</span><span>{tenant.instructor_limit}</span></div>
        </CardContent>
      </Card>
    </div>
  );
};

export default InstitutionSettings;
