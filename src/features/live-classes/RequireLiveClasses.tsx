import { Navigate } from "react-router-dom";
import { ReactNode } from "react";

/**
 * Wraps a Live Classes route. Redirects to the org's overview when the
 * `live_classes` feature flag is not enabled on the tenant ("Subscription
 * Library" plan tenants).
 */
export function RequireLiveClasses({
  enabled, fallbackTo, children,
}: { enabled: boolean; fallbackTo: string; children: ReactNode }) {
  if (!enabled) return <Navigate to={fallbackTo} replace />;
  return <>{children}</>;
}
