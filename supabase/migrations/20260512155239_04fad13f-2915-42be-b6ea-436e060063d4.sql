-- Phase 2: tenant-scoping helpers, limit enforcement, activity log

-- 1) Activity log table
CREATE TABLE public.tenant_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  actor_id UUID,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tenant_activity_tenant_created ON public.tenant_activity_log (tenant_id, created_at DESC);
ALTER TABLE public.tenant_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins read all activity"
  ON public.tenant_activity_log FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Tenant admins read own tenant activity"
  ON public.tenant_activity_log FOR SELECT TO authenticated
  USING (is_tenant_admin(auth.uid(), tenant_id));

CREATE POLICY "Authenticated users insert activity"
  ON public.tenant_activity_log FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = actor_id OR has_role(auth.uid(), 'admin'::app_role));

-- 2) Helper: get tenant_id from a user's profile
CREATE OR REPLACE FUNCTION public.user_tenant_id(_user_id UUID)
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT tenant_id FROM public.profiles WHERE user_id = _user_id LIMIT 1;
$$;

-- 3) Trigger: auto-stamp courses.tenant_id from creator's profile when null
CREATE OR REPLACE FUNCTION public.stamp_course_tenant()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.tenant_id IS NULL THEN
    NEW.tenant_id := public.user_tenant_id(COALESCE(NEW.created_by, NEW.instructor_id));
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_stamp_course_tenant
  BEFORE INSERT ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.stamp_course_tenant();

-- 4) Trigger: enforce seat_limit on enrollments
CREATE OR REPLACE FUNCTION public.enforce_tenant_seat_limit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t_id UUID;
  s_limit INT;
  used INT;
BEGIN
  SELECT c.tenant_id INTO t_id FROM public.courses c WHERE c.id = NEW.course_id;
  IF t_id IS NULL THEN RETURN NEW; END IF;

  SELECT seat_limit INTO s_limit FROM public.tenants WHERE id = t_id;
  IF s_limit IS NULL THEN RETURN NEW; END IF;

  SELECT COUNT(DISTINCT e.user_id) INTO used
  FROM public.enrollments e
  JOIN public.courses c ON c.id = e.course_id
  WHERE c.tenant_id = t_id;

  IF used >= s_limit AND NOT EXISTS (
    SELECT 1 FROM public.enrollments e2
    JOIN public.courses c2 ON c2.id = e2.course_id
    WHERE c2.tenant_id = t_id AND e2.user_id = NEW.user_id
  ) THEN
    RAISE EXCEPTION 'Tenant seat limit reached (% of %). Upgrade plan to add more learners.', used, s_limit
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_enforce_seat_limit
  BEFORE INSERT ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_tenant_seat_limit();

-- 5) Trigger: enforce instructor_limit on user_roles
CREATE OR REPLACE FUNCTION public.enforce_tenant_instructor_limit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t_id UUID;
  i_limit INT;
  used INT;
BEGIN
  IF NEW.role <> 'instructor'::app_role THEN RETURN NEW; END IF;
  t_id := COALESCE(NEW.tenant_id, public.user_tenant_id(NEW.user_id));
  IF t_id IS NULL THEN RETURN NEW; END IF;

  SELECT instructor_limit INTO i_limit FROM public.tenants WHERE id = t_id;
  IF i_limit IS NULL THEN RETURN NEW; END IF;

  SELECT COUNT(*) INTO used FROM public.user_roles
  WHERE role = 'instructor'::app_role AND tenant_id = t_id;

  IF used >= i_limit THEN
    RAISE EXCEPTION 'Tenant instructor limit reached (% of %).', used, i_limit
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_enforce_instructor_limit
  BEFORE INSERT ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_tenant_instructor_limit();

-- 6) Helper: log activity
CREATE OR REPLACE FUNCTION public.log_tenant_activity(
  _tenant_id UUID, _action TEXT, _target_type TEXT DEFAULT NULL,
  _target_id UUID DEFAULT NULL, _metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_id UUID;
BEGIN
  INSERT INTO public.tenant_activity_log (tenant_id, actor_id, action, target_type, target_id, metadata)
  VALUES (_tenant_id, auth.uid(), _action, _target_type, _target_id, _metadata)
  RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;