import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Resolves the tenant_admin's tenant.type and redirects to the org-specific
 * dashboard namespace. Used to migrate any legacy /tenant/* path or to land
 * a freshly-logged-in tenant_admin on the correct dashboard.
 */
export const useOrgRedirectPath = () => {
  const { user, userTenantId } = useAuth();
  // pure helper, callers consume async resolution via supabase
  return { user, userTenantId };
};

export const orgPathFor = (
  type: string | null | undefined,
  suffix: string = "/overview"
): string => {
  if (type === "institution" || type === "corporate" || type === "ngo" || type === "individual") {
    return `/${type}${suffix}`;
  }
  return "/tenant/dashboard"; // safe fallback if type is unknown
};

/**
 * Component: resolves the active tenant_admin's tenant type from the DB
 * and replaces the URL with the matching org dashboard. Used by the
 * legacy /tenant/* route shell so old bookmarks keep working.
 */
const LegacyTenantRedirect = ({ suffix = "/overview" }: { suffix?: string }) => {
  const { userTenantId } = useAuth();
  // We resolve synchronously via a local effect-less query trick: kick off
  // an async fetch, store the result on window, and bounce the user.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!userTenantId) return;
      const { data } = await supabase.from("tenants").select("type").eq("id", userTenantId).maybeSingle();
      if (cancelled || !data?.type) return;
      window.location.replace(`/${data.type}${suffix}`);
    })();
    return () => { cancelled = true; };
  }, [userTenantId, suffix]);
  if (!userTenantId) return <Navigate to="/login" replace />;
  return null;
};

export default LegacyTenantRedirect;
