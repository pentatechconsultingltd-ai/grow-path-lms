
-- ============ TENANTS ============
CREATE TABLE public.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  type public.tenant_type NOT NULL,
  status public.tenant_status NOT NULL DEFAULT 'active',
  plan public.tenant_plan NOT NULL DEFAULT 'freemium',
  admin_email TEXT NOT NULL,
  custom_domain TEXT UNIQUE,
  logo_url TEXT,
  brand_color TEXT NOT NULL DEFAULT '#534AB7',
  seat_limit INTEGER NOT NULL DEFAULT 50,
  instructor_limit INTEGER NOT NULL DEFAULT 5,
  storage_limit_gb INTEGER NOT NULL DEFAULT 10,
  feature_flags JSONB NOT NULL DEFAULT '{"certificates":true,"analytics":true,"white_label":false,"consulting":false}'::jsonb,
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  monthly_amount NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'KES',
  payment_method TEXT,
  next_renewal DATE,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT tenants_slug_format CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$'),
  CONSTRAINT tenants_slug_reserved CHECK (slug NOT IN ('www','admin','app','api','auth','dashboard','login','signup','public','static','assets','mail','help','support','docs','blog'))
);
CREATE INDEX idx_tenants_slug ON public.tenants(slug);
CREATE INDEX idx_tenants_custom_domain ON public.tenants(custom_domain);

ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_tenants_updated_at
BEFORE UPDATE ON public.tenants
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ TENANT ADMINS ============
CREATE TABLE public.tenant_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);
CREATE INDEX idx_tenant_admins_user ON public.tenant_admins(user_id);
ALTER TABLE public.tenant_admins ENABLE ROW LEVEL SECURITY;

-- Security definer helper: is `_user_id` an admin of `_tenant_id`?
CREATE OR REPLACE FUNCTION public.is_tenant_admin(_user_id UUID, _tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_admins WHERE user_id = _user_id AND tenant_id = _tenant_id
  );
$$;

-- ============ TENANT_ID on existing tables (nullable, non-breaking) ============
ALTER TABLE public.profiles  ADD COLUMN tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL;
ALTER TABLE public.courses   ADD COLUMN tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL;
ALTER TABLE public.user_roles ADD COLUMN tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL;
CREATE INDEX idx_profiles_tenant_id ON public.profiles(tenant_id);
CREATE INDEX idx_courses_tenant_id  ON public.courses(tenant_id);
CREATE INDEX idx_user_roles_tenant  ON public.user_roles(tenant_id);

-- ============ RLS POLICIES ============

-- TENANTS
CREATE POLICY "Anyone can read tenant branding"
ON public.tenants FOR SELECT
USING (true);

CREATE POLICY "Super admins manage tenants"
ON public.tenants FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Tenant admins update own tenant"
ON public.tenants FOR UPDATE
TO authenticated
USING (public.is_tenant_admin(auth.uid(), id))
WITH CHECK (public.is_tenant_admin(auth.uid(), id));

-- TENANT_ADMINS
CREATE POLICY "Super admins manage tenant_admins"
ON public.tenant_admins FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users see own tenant_admin rows"
ON public.tenant_admins FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
