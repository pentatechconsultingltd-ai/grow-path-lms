
-- 1) PROFILES: keep policy USING true but restrict columns at GRANT level for anon
REVOKE SELECT ON public.profiles FROM anon;
GRANT SELECT (id, user_id, full_name, avatar_url, bio, created_at) ON public.profiles TO anon;
-- authenticated keeps full access through existing policy
GRANT SELECT ON public.profiles TO authenticated;

-- 2) TENANTS: restrict anon to branding columns only
REVOKE SELECT ON public.tenants FROM anon;
GRANT SELECT (id, name, slug, type, status, logo_url, brand_color, secondary_color, custom_domain, beneficiary_label) ON public.tenants TO anon;
GRANT SELECT ON public.tenants TO authenticated;

-- 3) USER_ROLES: drop public SELECT, add owner + admin
DROP POLICY IF EXISTS "Roles viewable by everyone" ON public.user_roles;
CREATE POLICY "Users can view own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Fix self-referential INSERT policy: restrict to authenticated admins via has_role()
DROP POLICY IF EXISTS "Only admins can manage roles" ON public.user_roles;
CREATE POLICY "Only admins can insert roles"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

REVOKE SELECT, INSERT, UPDATE, DELETE ON public.user_roles FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;

-- 4) DISCUSSIONS: require authentication for reads
DROP POLICY IF EXISTS "Anyone can view discussions" ON public.discussions;
CREATE POLICY "Authenticated users can view discussions"
  ON public.discussions FOR SELECT
  TO authenticated
  USING (true);
REVOKE SELECT ON public.discussions FROM anon;

-- 5) LESSON_RESOURCES: require enrollment / staff
DROP POLICY IF EXISTS "Anyone can view lesson resources" ON public.lesson_resources;
CREATE POLICY "Enrolled or staff can view lesson resources"
  ON public.lesson_resources FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.lessons l
      JOIN public.modules m ON m.id = l.module_id
      JOIN public.courses c ON c.id = m.course_id
      WHERE l.id = lesson_resources.lesson_id
        AND (
          c.instructor_id = auth.uid()
          OR c.created_by = auth.uid()
          OR public.has_role(auth.uid(), 'admin'::app_role)
          OR (c.tenant_id IS NOT NULL AND public.is_tenant_admin(auth.uid(), c.tenant_id))
          OR EXISTS (
            SELECT 1 FROM public.enrollments e
            WHERE e.course_id = c.id AND e.user_id = auth.uid()
          )
        )
    )
  );
REVOKE SELECT ON public.lesson_resources FROM anon;

-- 6) QUIZ_QUESTIONS: require authentication
DROP POLICY IF EXISTS "Questions viewable with quiz" ON public.quiz_questions;
CREATE POLICY "Authenticated can view questions for accessible courses"
  ON public.quiz_questions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.quizzes q
      JOIN public.lessons l ON l.id = q.lesson_id
      JOIN public.modules m ON m.id = l.module_id
      JOIN public.courses c ON c.id = m.course_id
      WHERE q.id = quiz_questions.quiz_id
        AND (c.is_published = true OR c.instructor_id = auth.uid() OR c.created_by = auth.uid())
    )
  );
REVOKE SELECT ON public.quiz_questions FROM anon;
