
-- Status enum
DO $$ BEGIN
  CREATE TYPE public.tenant_signup_status AS ENUM ('pending','approved','rejected','waitlist');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.tenant_signup_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id uuid,
  email text NOT NULL,
  full_name text NOT NULL,
  phone text,
  department text,
  message text,
  status public.tenant_signup_status NOT NULL DEFAULT 'pending',
  cohort_id uuid,
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tsr_tenant ON public.tenant_signup_requests(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_tsr_user ON public.tenant_signup_requests(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_tsr_tenant_email_open
  ON public.tenant_signup_requests(tenant_id, lower(email))
  WHERE status IN ('pending','waitlist');

ALTER TABLE public.tenant_signup_requests ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_tsr_touch
  BEFORE UPDATE ON public.tenant_signup_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Anyone can submit
CREATE POLICY "Anyone can submit signup request"
  ON public.tenant_signup_requests FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'pending');

-- Applicant reads own
CREATE POLICY "Applicant reads own request"
  ON public.tenant_signup_requests FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Tenant admins & super admins manage requests for their tenant
CREATE POLICY "Tenant admins manage signup requests"
  ON public.tenant_signup_requests FOR ALL
  TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::app_role));

-- Seat usage helper (distinct trainees in cohorts of that tenant)
CREATE OR REPLACE FUNCTION public.tenant_seat_usage(_tenant_id uuid)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COUNT(DISTINCT cm.user_id)::int
  FROM public.cohort_members cm
  JOIN public.cohorts c ON c.id = cm.cohort_id
  WHERE c.tenant_id = _tenant_id;
$$;
