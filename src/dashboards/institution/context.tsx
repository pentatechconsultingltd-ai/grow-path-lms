import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { applyBrandColor, clearBrandColor, resolveTenantSlug } from "@/lib/tenant";

/**
 * Isolated state for the Institution dashboard.
 * Mounted only under /institution/* routes. Never imports from sibling org contexts.
 */
export interface InstitutionTenant {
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
  feature_flags: { certificates?: boolean; analytics?: boolean; white_label?: boolean; consulting?: boolean; live_classes?: boolean };
  monthly_amount: number;
  currency: string;
  next_renewal: string | null;
  created_at: string;
}

interface InstitutionContextValue {
  tenant: InstitutionTenant | null;
  notFound: boolean;
  slug: string | null;
  loading: boolean;
  isWhiteLabel: boolean;
  refresh: () => Promise<void>;
}

const InstitutionContext = createContext<InstitutionContextValue | undefined>(undefined);

export const InstitutionProvider = ({ children }: { children: ReactNode }) => {
  const [tenant, setTenant] = useState<InstitutionTenant | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [slug, setSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const s = resolveTenantSlug();
    setSlug(s);
    if (!s) { setTenant(null); setNotFound(false); clearBrandColor(); setLoading(false); return; }
    const { data } = await (supabase.from("tenant_branding" as any).select("*").eq("slug", s).maybeSingle() as any);
    if (data && data.type === "institution") {
      setTenant(data as unknown as InstitutionTenant);
      setNotFound(false);
      applyBrandColor(data.brand_color);
    } else if (data) {
      // Wrong org type for this dashboard tree, treat as not found here.
      setTenant(null); setNotFound(true); clearBrandColor();
    } else {
      setTenant(null); setNotFound(true); clearBrandColor();
    }
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  return (
    <InstitutionContext.Provider value={{
      tenant, notFound, slug, loading,
      isWhiteLabel: !!tenant?.feature_flags?.white_label,
      refresh: load,
    }}>{children}</InstitutionContext.Provider>
  );
};

export const useInstitution = () => {
  const ctx = useContext(InstitutionContext);
  if (!ctx) throw new Error("useInstitution must be used within InstitutionProvider");
  return ctx;
};
