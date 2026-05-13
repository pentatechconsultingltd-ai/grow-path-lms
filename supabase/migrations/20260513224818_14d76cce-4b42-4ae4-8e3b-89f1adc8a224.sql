
-- Server-side seat-limit enforcement on cohort_members (corporate trainee path)
CREATE OR REPLACE FUNCTION public.enforce_cohort_seat_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  t_id UUID;
  s_limit INT;
  cohort_limit INT;
  used_tenant INT;
  used_cohort INT;
BEGIN
  SELECT c.tenant_id, c.seat_limit INTO t_id, cohort_limit
  FROM public.cohorts c WHERE c.id = NEW.cohort_id;

  IF t_id IS NULL THEN RETURN NEW; END IF;

  -- Per-cohort cap
  SELECT COUNT(*) INTO used_cohort FROM public.cohort_members WHERE cohort_id = NEW.cohort_id;
  IF cohort_limit IS NOT NULL AND used_cohort >= cohort_limit THEN
    RAISE EXCEPTION 'Cohort seat limit reached (% of %).', used_cohort, cohort_limit
      USING ERRCODE = 'check_violation';
  END IF;

  -- Per-tenant cap (count distinct trainees across cohorts)
  SELECT seat_limit INTO s_limit FROM public.tenants WHERE id = t_id;
  IF s_limit IS NULL THEN RETURN NEW; END IF;

  SELECT COUNT(DISTINCT cm.user_id) INTO used_tenant
  FROM public.cohort_members cm
  JOIN public.cohorts ch ON ch.id = cm.cohort_id
  WHERE ch.tenant_id = t_id;

  IF used_tenant >= s_limit AND NOT EXISTS (
    SELECT 1 FROM public.cohort_members cm2
    JOIN public.cohorts ch2 ON ch2.id = cm2.cohort_id
    WHERE ch2.tenant_id = t_id AND cm2.user_id = NEW.user_id
  ) THEN
    RAISE EXCEPTION 'Tenant seat limit reached (% of %). Upgrade plan to add more trainees.', used_tenant, s_limit
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_cohort_seat_limit ON public.cohort_members;
CREATE TRIGGER trg_enforce_cohort_seat_limit
  BEFORE INSERT ON public.cohort_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_cohort_seat_limit();

-- Tenant-scoped storage bucket for branding & CSV imports
INSERT INTO storage.buckets (id, name, public)
VALUES ('tenant-assets', 'tenant-assets', false)
ON CONFLICT (id) DO NOTHING;

-- RLS: object name MUST be prefixed with the tenant_id (e.g. "<tenant_id>/branding/logo.png")
DROP POLICY IF EXISTS "Tenant admins read tenant assets"   ON storage.objects;
DROP POLICY IF EXISTS "Tenant admins write tenant assets"  ON storage.objects;
DROP POLICY IF EXISTS "Tenant admins update tenant assets" ON storage.objects;
DROP POLICY IF EXISTS "Tenant admins delete tenant assets" ON storage.objects;
DROP POLICY IF EXISTS "Tenant members read tenant assets"  ON storage.objects;

CREATE POLICY "Tenant members read tenant assets"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'tenant-assets'
    AND public.user_tenant_id(auth.uid())::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Tenant admins write tenant assets"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'tenant-assets'
    AND public.is_tenant_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Tenant admins update tenant assets"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'tenant-assets'
    AND public.is_tenant_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Tenant admins delete tenant assets"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'tenant-assets'
    AND public.is_tenant_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
  );
