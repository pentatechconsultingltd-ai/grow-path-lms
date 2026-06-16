
-- 1. discussions: enrollment/instructor/admin scoped reads
DROP POLICY IF EXISTS "Authenticated users can view discussions" ON public.discussions;
CREATE POLICY "Enrolled users, instructors, and admins can view discussions"
ON public.discussions FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.lessons l
    JOIN public.modules m ON m.id = l.module_id
    JOIN public.enrollments e ON e.course_id = m.course_id
    WHERE l.id = discussions.lesson_id
      AND e.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1
    FROM public.lessons l
    JOIN public.modules m ON m.id = l.module_id
    JOIN public.courses c ON c.id = m.course_id
    WHERE l.id = discussions.lesson_id
      AND (c.instructor_id = auth.uid() OR c.created_by = auth.uid())
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
  OR auth.uid() = user_id
);

-- 2. institution_members: restrict to members of same institution + admins/instructors
DROP POLICY IF EXISTS "Anyone can view members" ON public.institution_members;
REVOKE SELECT ON public.institution_members FROM anon;
CREATE POLICY "Members, instructors, and admins can view institution members"
ON public.institution_members FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM public.institution_members im
    WHERE im.user_id = auth.uid() AND im.institution_id = institution_members.institution_id
  )
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
  OR public.has_role(auth.uid(), 'instructor'::public.app_role)
);

-- 3. platform_settings: add is_public flag; anon only reads public keys
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false;
DROP POLICY IF EXISTS "Anyone can view settings" ON public.platform_settings;
CREATE POLICY "Public settings readable by anyone"
ON public.platform_settings FOR SELECT
TO anon, authenticated
USING (is_public = true OR auth.uid() IS NOT NULL);

-- 4. profiles: restrict raw table to authenticated; expose limited public view to anon
DROP POLICY IF EXISTS "Profiles viewable by everyone" ON public.profiles;
REVOKE SELECT ON public.profiles FROM anon;
CREATE POLICY "Authenticated users can view profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (true);

CREATE OR REPLACE VIEW public.public_profiles
WITH (security_invoker = true) AS
SELECT user_id, full_name, avatar_url, bio
FROM public.profiles;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- 5. tenants: restrict raw table to authenticated members/admins; expose branding view to anon
DROP POLICY IF EXISTS "Anyone can read tenant branding" ON public.tenants;
REVOKE SELECT ON public.tenants FROM anon;
CREATE POLICY "Tenant members and admins can read tenant"
ON public.tenants FOR SELECT
TO authenticated
USING (
  public.user_tenant_id(auth.uid()) = id
  OR public.is_tenant_admin(auth.uid(), id)
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
);

CREATE OR REPLACE VIEW public.tenant_branding
WITH (security_invoker = true) AS
SELECT id, name, slug, type, status, logo_url, brand_color, secondary_color, custom_domain, beneficiary_label
FROM public.tenants;
GRANT SELECT ON public.tenant_branding TO anon, authenticated;

-- 6. Remove broad public-listing policy on course-thumbnails (public CDN access still works without it)
DROP POLICY IF EXISTS "course-thumbnails public read" ON storage.objects;
