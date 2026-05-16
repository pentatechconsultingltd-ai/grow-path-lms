import { Building2, ArrowLeft } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useTenant } from "@/contexts/TenantContext";

const TenantNotFound = () => {
  const { slug } = useTenant();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
          <Building2 className="h-6 w-6 text-destructive" />
        </div>
        <h1 className="text-2xl font-bold">Tenant not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We couldn't find a workspace for <span className="font-mono">{slug}</span>.
          Check the URL or contact your administrator.
        </p>
        <Button asChild className="mt-6" variant="outline">
          <a href="https://cloudproject.click">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go to main site
          </a>
        </Button>
      </div>
    </div>
  );
};

export default TenantNotFound;
