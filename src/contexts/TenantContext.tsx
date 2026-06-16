import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { applyBrandColor, clearBrandColor, resolveTenantSlug } from "@/lib/tenant";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  type: "institution" | "corporate" | "ngo" | "individual";
  status: "active" | "suspended" | "trial";
  plan: "freemium" | "growth" | "enterprise" | "custom";
  admin_email: string;
  custom_domain: string | null;
  logo_url: string | null;
  brand_color: string;
  seat_limit: number;
  instructor_limit: number;
  storage_limit_gb: number;
  feature_flags: {
    certificates?: boolean;
    analytics?: boolean;
    white_label?: boolean;
    consulting?: boolean;
    live_classes?: boolean;
    subscription_library?: boolean;
  };
  monthly_amount: number;
  currency: string;
  next_renewal: string | null;
  created_at: string;
}

interface TenantContextValue {
  tenant: Tenant | null;
  /** True when we resolved a slug from the URL but no tenant matched it. */
  notFound: boolean;
  /** The slug parsed from the hostname/query, regardless of resolution. */
  slug: string | null;
  loading: boolean;
  isWhiteLabel: boolean;
  refresh: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | undefined>(undefined);

export const TenantProvider = ({ children }: { children: ReactNode }) => {
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [slug, setSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const s = resolveTenantSlug();
    setSlug(s);
    if (!s) {
      setTenant(null);
      setNotFound(false);
      clearBrandColor();
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("tenant_branding" as any)
      .select("*")
      .eq("slug", s)
      .maybeSingle();
    if (data) {
      const t = data as any;
      setTenant(t as unknown as Tenant);
      setNotFound(false);
      applyBrandColor(t.brand_color);
    } else {
      setTenant(null);
      setNotFound(true);
      clearBrandColor();
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <TenantContext.Provider
      value={{
        tenant,
        notFound,
        slug,
        loading,
        isWhiteLabel: !!tenant?.feature_flags?.white_label,
        refresh: load,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = () => {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error("useTenant must be used within TenantProvider");
  return ctx;
};
