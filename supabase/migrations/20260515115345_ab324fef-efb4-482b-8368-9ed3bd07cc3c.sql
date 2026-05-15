
-- Tenant onboarding config
CREATE TABLE public.tenant_onboarding_config (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  org_type TEXT NOT NULL,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tenant_onboarding_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant admins manage onboarding config"
ON public.tenant_onboarding_config FOR ALL TO authenticated
USING (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE TRIGGER trg_tenant_onboarding_config_updated
BEFORE UPDATE ON public.tenant_onboarding_config
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Departments
CREATE TABLE public.tenant_departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  head_user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tenant_departments_tenant ON public.tenant_departments(tenant_id);
ALTER TABLE public.tenant_departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant admins manage departments"
ON public.tenant_departments FOR ALL TO authenticated
USING (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Members read own tenant departments"
ON public.tenant_departments FOR SELECT TO authenticated
USING (public.user_tenant_id(auth.uid()) = tenant_id);

-- Trainee notes (admin-only)
CREATE TABLE public.trainee_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  trainee_user_id UUID NOT NULL,
  author_id UUID NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_trainee_notes_trainee ON public.trainee_notes(tenant_id, trainee_user_id);
ALTER TABLE public.trainee_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant admins manage trainee notes"
ON public.trainee_notes FOR ALL TO authenticated
USING (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE TRIGGER trg_trainee_notes_updated
BEFORE UPDATE ON public.trainee_notes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Mentor assignment
CREATE TABLE public.trainee_mentors (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  trainee_user_id UUID NOT NULL,
  mentor_user_id UUID NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, trainee_user_id)
);
ALTER TABLE public.trainee_mentors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant admins manage mentor assignments"
ON public.trainee_mentors FOR ALL TO authenticated
USING (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.is_tenant_admin(auth.uid(), tenant_id) OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Trainees read own mentor"
ON public.trainee_mentors FOR SELECT TO authenticated
USING (trainee_user_id = auth.uid() OR mentor_user_id = auth.uid());

-- Profile additions
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS department_id UUID,
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ;

-- Last-active trigger driven by lesson progress
CREATE OR REPLACE FUNCTION public.touch_profile_last_active()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.profiles SET last_active_at = now() WHERE user_id = NEW.user_id;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_lesson_progress_touch_profile ON public.lesson_progress;
CREATE TRIGGER trg_lesson_progress_touch_profile
AFTER INSERT OR UPDATE ON public.lesson_progress
FOR EACH ROW EXECUTE FUNCTION public.touch_profile_last_active();

-- Corporate invitations enhancement
ALTER TABLE public.corporate_invitations
  ADD COLUMN IF NOT EXISTS auto_reminder BOOLEAN NOT NULL DEFAULT true;

-- Tenant beneficiary label
ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS beneficiary_label TEXT NOT NULL DEFAULT 'Trainee';
