import { Badge } from "@/components/ui/badge";
import { AlertTriangle } from "@/components/icons";

export function isAtRisk(lastActive: string | null | undefined): boolean {
  if (!lastActive) return true;
  return new Date(lastActive).getTime() < Date.now() - 14 * 86400000;
}

export const AtRiskBadge = ({ lastActive }: { lastActive: string | null | undefined }) => {
  if (!isAtRisk(lastActive)) return null;
  return (
    <Badge variant="destructive" className="gap-1">
      <AlertTriangle className="h-3 w-3" /> At risk
    </Badge>
  );
};
