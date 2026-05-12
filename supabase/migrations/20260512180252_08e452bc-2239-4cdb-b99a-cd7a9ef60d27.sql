-- Reclassify existing 'admin' rows
UPDATE public.user_roles ur
SET role = 'tenant_admin'::public.app_role,
    tenant_id = ta.tenant_id
FROM public.tenant_admins ta
WHERE ur.user_id = ta.user_id
  AND ur.role = 'admin'::public.app_role;

UPDATE public.user_roles
SET role = 'super_admin'::public.app_role,
    tenant_id = NULL
WHERE role = 'admin'::public.app_role;

-- Backfill tenant_id from profiles where missing
UPDATE public.user_roles ur
SET tenant_id = p.tenant_id
FROM public.profiles p
WHERE ur.user_id = p.user_id
  AND ur.tenant_id IS NULL
  AND p.tenant_id IS NOT NULL
  AND ur.role IN ('instructor'::public.app_role, 'student'::public.app_role, 'tenant_admin'::public.app_role);

-- Back-compat has_role: 'admin' and 'super_admin' are now equivalent
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND (
        role = _role
        OR (_role = 'admin'::public.app_role       AND role = 'super_admin'::public.app_role)
        OR (_role = 'super_admin'::public.app_role AND role = 'admin'::public.app_role)
      )
  )
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('super_admin'::public.app_role, 'admin'::public.app_role)
  )
$$;

-- Guard: forbid future 'admin' writes; require tenant_id for tenant_admin
CREATE OR REPLACE FUNCTION public.user_roles_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NEW.role = 'admin'::public.app_role THEN
    RAISE EXCEPTION 'Role "admin" is deprecated. Use "super_admin" or "tenant_admin".'
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.role = 'tenant_admin'::public.app_role AND NEW.tenant_id IS NULL THEN
    RAISE EXCEPTION 'tenant_admin rows require tenant_id.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_roles_guard_trg ON public.user_roles;
CREATE TRIGGER user_roles_guard_trg
BEFORE INSERT OR UPDATE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.user_roles_guard();