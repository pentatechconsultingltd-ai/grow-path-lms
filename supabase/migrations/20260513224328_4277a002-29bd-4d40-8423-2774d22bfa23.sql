
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password_changed BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.cohorts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  department TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  seat_limit INT NOT NULL DEFAULT 50,
  archived_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cohorts_tenant ON public.cohorts(tenant_id);

CREATE TABLE IF NOT EXISTS public.cohort_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id UUID NOT NULL REFERENCES public.cohorts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cohort_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_cohort_members_user ON public.cohort_members(user_id);

CREATE TABLE IF NOT EXISTS public.cohort_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id UUID NOT NULL REFERENCES public.cohorts(id) ON DELETE CASCADE,
  course_id UUID NOT NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT false,
  deadline DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cohort_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.cohort_join_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id UUID NOT NULL REFERENCES public.cohorts(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ,
  max_uses INT,
  uses_count INT NOT NULL DEFAULT 0,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.corporate_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  cohort_id UUID REFERENCES public.cohorts(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  full_name TEXT,
  token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',
  invited_by UUID,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '14 days'),
  accepted_at TIMESTAMPTZ,
  accepted_user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_corp_invites_tenant ON public.corporate_invitations(tenant_id);

ALTER TABLE public.cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohort_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohort_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohort_join_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corporate_invitations ENABLE ROW LEVEL SECURITY;

-- cohorts
CREATE POLICY "Super admins manage cohorts" ON public.cohorts
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Tenant admins manage own cohorts" ON public.cohorts
  FOR ALL TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id))
  WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id));
CREATE POLICY "Members read own cohort" ON public.cohorts
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cohort_members cm WHERE cm.cohort_id = cohorts.id AND cm.user_id = auth.uid()));

CREATE TRIGGER trg_cohorts_updated
  BEFORE UPDATE ON public.cohorts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- cohort_members
CREATE POLICY "Tenant admins manage cohort_members" ON public.cohort_members
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cohorts c
                 WHERE c.id = cohort_members.cohort_id
                   AND (public.is_tenant_admin(auth.uid(), c.tenant_id)
                        OR public.has_role(auth.uid(), 'admin'::public.app_role))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cohorts c
                      WHERE c.id = cohort_members.cohort_id
                        AND (public.is_tenant_admin(auth.uid(), c.tenant_id)
                             OR public.has_role(auth.uid(), 'admin'::public.app_role))));
CREATE POLICY "Members see own membership" ON public.cohort_members
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- cohort_courses
CREATE POLICY "Tenant admins manage cohort_courses" ON public.cohort_courses
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cohorts c
                 WHERE c.id = cohort_courses.cohort_id
                   AND (public.is_tenant_admin(auth.uid(), c.tenant_id)
                        OR public.has_role(auth.uid(), 'admin'::public.app_role))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cohorts c
                      WHERE c.id = cohort_courses.cohort_id
                        AND (public.is_tenant_admin(auth.uid(), c.tenant_id)
                             OR public.has_role(auth.uid(), 'admin'::public.app_role))));
CREATE POLICY "Members read own cohort_courses" ON public.cohort_courses
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cohort_members cm
                 WHERE cm.cohort_id = cohort_courses.cohort_id
                   AND cm.user_id = auth.uid()));

-- cohort_join_links
CREATE POLICY "Tenant admins manage join links" ON public.cohort_join_links
  FOR ALL TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role));

-- corporate_invitations
CREATE POLICY "Tenant admins manage corp invitations" ON public.corporate_invitations
  FOR ALL TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role));
