
-- Helper: is the user a member of a given cohort? (bypasses RLS)
CREATE OR REPLACE FUNCTION public.is_cohort_member(_user_id uuid, _cohort_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.cohort_members
    WHERE user_id = _user_id AND cohort_id = _cohort_id
  );
$$;

-- Helper: tenant_id of a cohort (bypasses RLS)
CREATE OR REPLACE FUNCTION public.cohort_tenant_id(_cohort_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tenant_id FROM public.cohorts WHERE id = _cohort_id;
$$;

-- Rewrite cohorts "Members read own cohort" to avoid querying cohort_members directly
DROP POLICY IF EXISTS "Members read own cohort" ON public.cohorts;
CREATE POLICY "Members read own cohort" ON public.cohorts
FOR SELECT TO authenticated
USING (public.is_cohort_member(auth.uid(), id));

-- Rewrite cohort_members "Tenant admins manage cohort_members" to avoid querying cohorts directly
DROP POLICY IF EXISTS "Tenant admins manage cohort_members" ON public.cohort_members;
CREATE POLICY "Tenant admins manage cohort_members" ON public.cohort_members
FOR ALL TO authenticated
USING (
  public.is_tenant_admin(auth.uid(), public.cohort_tenant_id(cohort_id))
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
)
WITH CHECK (
  public.is_tenant_admin(auth.uid(), public.cohort_tenant_id(cohort_id))
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);

-- Same recursion risk applies between cohorts <-> cohort_courses; fix similarly
DROP POLICY IF EXISTS "Members read own cohort_courses" ON public.cohort_courses;
CREATE POLICY "Members read own cohort_courses" ON public.cohort_courses
FOR SELECT TO authenticated
USING (public.is_cohort_member(auth.uid(), cohort_id));

DROP POLICY IF EXISTS "Tenant admins manage cohort_courses" ON public.cohort_courses;
CREATE POLICY "Tenant admins manage cohort_courses" ON public.cohort_courses
FOR ALL TO authenticated
USING (
  public.is_tenant_admin(auth.uid(), public.cohort_tenant_id(cohort_id))
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
)
WITH CHECK (
  public.is_tenant_admin(auth.uid(), public.cohort_tenant_id(cohort_id))
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);
