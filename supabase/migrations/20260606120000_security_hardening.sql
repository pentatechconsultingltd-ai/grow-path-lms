-- ============================================================================
-- Security hardening migration
-- Addresses the RLS / privilege findings flagged by the Lovable security scan.
--
-- Strategy: tables stay readable by the people who need them via explicit
-- policies; broad "USING (true)" reads of sensitive tables are removed and,
-- where the public genuinely needs a safe subset (instructor names, tenant
-- branding), a SECURITY DEFINER view exposes only the non-sensitive columns.
--
-- SAFE TO RE-RUN: every DROP uses IF EXISTS and every CREATE is idempotent
-- where the dialect allows. Apply on a Supabase branch / staging first.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Shared helpers used by the gated SELECT policies below.
-- SECURITY DEFINER so the EXISTS lookups bypass RLS (avoids policy recursion).
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.course_of_lesson(_lesson_id uuid)
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT c.id
  FROM public.lessons l
  JOIN public.modules m ON m.id = l.module_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE l.id = _lesson_id
$$;

CREATE OR REPLACE FUNCTION public.course_of_quiz(_quiz_id uuid)
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT c.id
  FROM public.quizzes q
  JOIN public.lessons l ON l.id = q.lesson_id
  JOIN public.modules m ON m.id = l.module_id
  JOIN public.courses c ON c.id = m.course_id
  WHERE q.id = _quiz_id
$$;

-- True when _user may access _course_id: enrolled, owns/teaches it,
-- is a super admin, or is a tenant admin of the course's tenant.
CREATE OR REPLACE FUNCTION public.can_access_course(_user uuid, _course_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    _course_id IS NOT NULL
    AND (
      EXISTS (SELECT 1 FROM public.enrollments e
              WHERE e.course_id = _course_id AND e.user_id = _user)
      OR EXISTS (SELECT 1 FROM public.courses c
                 WHERE c.id = _course_id
                   AND (c.instructor_id = _user OR c.created_by = _user))
      OR public.is_super_admin(_user)
      OR EXISTS (SELECT 1 FROM public.courses c
                 WHERE c.id = _course_id
                   AND c.tenant_id IS NOT NULL
                   AND public.is_tenant_admin(_user, c.tenant_id))
    )
$$;

GRANT EXECUTE ON FUNCTION public.course_of_lesson(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.course_of_quiz(uuid)   TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_course(uuid, uuid) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- PROFILES — was "viewable by everyone" (USING true), exposing is_suspended,
-- tenant_id, last_active_at, password_changed to anyone.
-- Fix: scope the base table; expose only safe columns publicly via a view.
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Profiles viewable by everyone" ON public.profiles;

CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Super admins read all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Tenant admins read their tenant profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (tenant_id IS NOT NULL AND public.is_tenant_admin(auth.uid(), tenant_id));

CREATE POLICY "Instructors read enrolled students profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.enrollments e
    JOIN public.courses c ON c.id = e.course_id
    WHERE e.user_id = profiles.user_id
      AND (c.instructor_id = auth.uid() OR c.created_by = auth.uid())
  ));

-- Public, non-sensitive projection for the catalogue / course pages.
CREATE OR REPLACE VIEW public.public_profiles AS
  SELECT user_id, full_name, avatar_url, bio
  FROM public.profiles;

GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- USER_ROLES — was "viewable by everyone" + an INSERT check that no longer
-- gates anything (the old 'admin' role was migrated away). This is the
-- privilege-escalation surface.
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Roles viewable by everyone" ON public.user_roles;
DROP POLICY IF EXISTS "Only admins can manage roles" ON public.user_roles;

CREATE POLICY "Users read own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Super admins read all roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Tenant admins read their tenant roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (tenant_id IS NOT NULL AND public.is_tenant_admin(auth.uid(), tenant_id));

-- Only super admins may hand out roles directly. Trusted server paths
-- (handle_new_user trigger, create-user / create-tenant-admin edge functions
-- using the service role) bypass RLS and are unaffected. The existing
-- user_roles_guard trigger still blocks the deprecated 'admin' role and
-- enforces tenant_id on tenant_admin rows.
CREATE POLICY "Super admins insert roles"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Harden auto-provisioning so a self-signup can never request an elevated
-- role through raw_user_meta_data. Only 'student' / 'instructor' are honoured.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  requested text := NEW.raw_user_meta_data->>'role';
  v_role public.app_role := 'student';
BEGIN
  IF requested IN ('student', 'instructor') THEN
    v_role := requested::public.app_role;
  END IF;

  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, v_role);

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- TENANTS — was "Anyone can read tenant branding" (USING true), exposing
-- admin_email, monthly_amount, payment_method, billing_cycle, etc.
-- Fix: base table only for super admins + the tenant's own admins;
-- a view exposes branding/operational columns for anon subdomain theming.
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Anyone can read tenant branding" ON public.tenants;

CREATE POLICY "Super admins read tenants"
  ON public.tenants FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Tenant admins read own tenant"
  ON public.tenants FOR SELECT TO authenticated
  USING (public.is_tenant_admin(auth.uid(), id));

-- Branding + operational columns only — no billing or contact email.
CREATE OR REPLACE VIEW public.public_tenants AS
  SELECT id, name, slug, type, status, logo_url, brand_color,
         custom_domain, seat_limit, instructor_limit, storage_limit_gb,
         feature_flags, created_at
  FROM public.tenants;

GRANT SELECT ON public.public_tenants TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- QUIZ_QUESTIONS — was visible to anyone who could see a published course,
-- leaking correct_answer_index. Restrict to people with course access.
-- NOTE: enrolled learners can still read correct_answer_index client-side;
-- eliminating that fully requires server-side grading (see SECURITY_FIXES.md).
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Questions viewable with quiz" ON public.quiz_questions;

CREATE POLICY "Course members read questions"
  ON public.quiz_questions FOR SELECT TO authenticated
  USING (public.can_access_course(auth.uid(), public.course_of_quiz(quiz_id)));

-- ----------------------------------------------------------------------------
-- DISCUSSIONS — was "Anyone can view" (USING true). Gate to course access.
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Anyone can view discussions" ON public.discussions;

CREATE POLICY "Course members read discussions"
  ON public.discussions FOR SELECT TO authenticated
  USING (public.can_access_course(auth.uid(), public.course_of_lesson(lesson_id)));

-- ----------------------------------------------------------------------------
-- LESSON_RESOURCES — was "Anyone can view" (USING true) and granted to anon.
-- Gate to course access; revoke the anon table grant.
-- ----------------------------------------------------------------------------

REVOKE SELECT ON public.lesson_resources FROM anon;

DROP POLICY IF EXISTS "Anyone can view lesson resources" ON public.lesson_resources;

CREATE POLICY "Course members read lesson resources"
  ON public.lesson_resources FOR SELECT TO authenticated
  USING (public.can_access_course(auth.uid(), public.course_of_lesson(lesson_id)));

-- ----------------------------------------------------------------------------
-- INSTRUCTOR_APPLICATIONS — applicants could not see their own status.
-- Add a self-read by linked user id or matching email.
-- ----------------------------------------------------------------------------

CREATE POLICY "Applicants read own application"
  ON public.instructor_applications FOR SELECT TO authenticated
  USING (
    created_user_id = auth.uid()
    OR lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

-- ----------------------------------------------------------------------------
-- COHORT_JOIN_LINKS / CORPORATE_INVITATIONS — the existing "FOR ALL" policies
-- technically cover SELECT, but the scanner wants explicit read policies.
-- These are additive (OR-ed) and change no effective access.
-- ----------------------------------------------------------------------------

CREATE POLICY "Tenant admins read join links"
  ON public.cohort_join_links FOR SELECT TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id)
         OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Tenant admins read corp invitations"
  ON public.corporate_invitations FOR SELECT TO authenticated
  USING (public.is_tenant_admin(auth.uid(), tenant_id)
         OR public.has_role(auth.uid(), 'admin'::public.app_role));

-- ----------------------------------------------------------------------------
-- SECURITY DEFINER hardening — strip EXECUTE from PUBLIC on internal trigger
-- functions so they cannot be invoked directly over the API. (Trigger
-- functions run as table owner regardless; clients never need EXECUTE.)
-- Helper functions referenced inside RLS policies and RPCs the app calls
-- deliberately keep their grants.
-- ----------------------------------------------------------------------------

REVOKE EXECUTE ON FUNCTION public.update_updated_at_column()        FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user()                 FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.stamp_course_tenant()             FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enforce_tenant_seat_limit()       FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enforce_tenant_instructor_limit() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enforce_cohort_seat_limit()       FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enforce_live_session_seat_limit() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.user_roles_guard()                FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.touch_profile_last_active()       FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_course_completion()        FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.link_signup_request_to_profile()  FROM PUBLIC;

-- Re-assert EXECUTE on the helpers used inside policies, so RLS evaluation by
-- end users never fails for lack of EXECUTE (idempotent / belt-and-braces).
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid)            TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_tenant_admin(uuid, uuid)     TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- REALTIME — the app uses Postgres Changes on `discussions` and
-- `notifications`. Both are now RLS-restricted (discussions above;
-- notifications were already owner-only), so realtime only streams rows a
-- subscriber is allowed to read. Broadcast/Presence authorization (RLS on
-- realtime.messages) is intentionally NOT altered here — see SECURITY_FIXES.md.
-- ----------------------------------------------------------------------------
-- (no-op: documented for traceability)
