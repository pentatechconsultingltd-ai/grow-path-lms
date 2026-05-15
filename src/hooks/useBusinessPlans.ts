import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { audiences, AudienceKey, PlanTier } from "@/data/businessPlans";

export interface DbPlan {
  id: string;
  audience: AudienceKey;
  name: string;
  price_label: string;
  price_suffix: string | null;
  cta_label: string;
  cta_to: string;
  features: string[];
  is_recommended: boolean;
  sort_order: number;
  is_active: boolean;
}

const toTier = (p: DbPlan): PlanTier => ({
  name: p.name as PlanTier["name"],
  price: p.price_label,
  priceSuffix: p.price_suffix ?? undefined,
  highlight: p.is_recommended,
  features: p.features ?? [],
  cta: { label: p.cta_label, to: p.cta_to },
});

const fallback: Record<AudienceKey, PlanTier[]> = {
  institutions: audiences.institutions.tiers,
  ngos: audiences.ngos.tiers,
  corporates: audiences.corporates.tiers,
  individuals: audiences.individuals.tiers,
};

export function useBusinessPlans() {
  const [plansByAudience, setPlansByAudience] = useState<Record<AudienceKey, PlanTier[]>>(fallback);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data, error } = await supabase
        .from("business_plans")
        .select("*")
        .eq("is_active", true)
        .order("audience", { ascending: true })
        .order("sort_order", { ascending: true });

      if (!mounted) return;
      if (error || !data || data.length === 0) {
        setLoading(false);
        return;
      }
      const grouped: Record<AudienceKey, PlanTier[]> = {
        institutions: [],
        ngos: [],
        corporates: [],
        individuals: [],
      };
      for (const row of data as DbPlan[]) {
        if (grouped[row.audience]) grouped[row.audience].push(toTier(row));
      }
      // Use fallback for any audience with no rows
      (Object.keys(grouped) as AudienceKey[]).forEach((k) => {
        if (grouped[k].length === 0) grouped[k] = fallback[k];
      });
      setPlansByAudience(grouped);
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return { plansByAudience, loading };
}
