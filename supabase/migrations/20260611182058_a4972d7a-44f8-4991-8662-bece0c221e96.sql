
-- ============ course-thumbnails (public) policies ============
DROP POLICY IF EXISTS "course-thumbnails public read" ON storage.objects;
DROP POLICY IF EXISTS "course-thumbnails owner insert" ON storage.objects;
DROP POLICY IF EXISTS "course-thumbnails owner update" ON storage.objects;
DROP POLICY IF EXISTS "course-thumbnails owner delete" ON storage.objects;

CREATE POLICY "course-thumbnails public read"
ON storage.objects FOR SELECT
USING (bucket_id = 'course-thumbnails');

CREATE POLICY "course-thumbnails owner insert"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'course-thumbnails'
  AND (
    public.has_role(auth.uid(), 'instructor'::app_role)
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'super_admin'::app_role)
  )
);

CREATE POLICY "course-thumbnails owner update"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'course-thumbnails'
  AND (owner = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'super_admin'::app_role))
);

CREATE POLICY "course-thumbnails owner delete"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'course-thumbnails'
  AND (owner = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'super_admin'::app_role))
);

-- ============ course-content (will be flipped to private) policies ============
-- Drop legacy public-read policies
DROP POLICY IF EXISTS "Course content publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Public read course content" ON storage.objects;
DROP POLICY IF EXISTS "course-content public read" ON storage.objects;

-- Helper: is the requesting user enrolled in the course that owns the given storage path?
-- Path convention: lessons/{owner_user_id}/{filename}. We can't infer course from path alone,
-- so we authorize via the lessons table: enrolled users may read any lesson file URL that
-- matches a lesson row they have access to. The edge function is the primary gate using
-- service_role; this policy keeps owners able to manage their own uploads via the client.

DROP POLICY IF EXISTS "course-content owner read" ON storage.objects;
DROP POLICY IF EXISTS "course-content owner write" ON storage.objects;
DROP POLICY IF EXISTS "course-content owner update" ON storage.objects;
DROP POLICY IF EXISTS "course-content owner delete" ON storage.objects;
DROP POLICY IF EXISTS "course-content admin all" ON storage.objects;

CREATE POLICY "course-content owner read"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'course-content'
  AND (
    owner = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'super_admin'::app_role)
  )
);

CREATE POLICY "course-content owner write"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'course-content'
  AND (
    public.has_role(auth.uid(), 'instructor'::app_role)
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'super_admin'::app_role)
  )
);

CREATE POLICY "course-content owner update"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'course-content'
  AND (owner = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'super_admin'::app_role))
);

CREATE POLICY "course-content owner delete"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'course-content'
  AND (owner = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'super_admin'::app_role))
);

-- Helper for the signed-URL edge function (called with service_role, but useful for auditing logic)
CREATE OR REPLACE FUNCTION public.user_can_access_lesson_file(_user_id uuid, _file_url text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.lessons l
    JOIN public.modules m ON m.id = l.module_id
    JOIN public.enrollments e ON e.course_id = m.course_id
    WHERE e.user_id = _user_id
      AND (l.file_url = _file_url OR l.video_url = _file_url)
  ) OR EXISTS (
    SELECT 1
    FROM public.lesson_resources lr
    JOIN public.lessons l ON l.id = lr.lesson_id
    JOIN public.modules m ON m.id = l.module_id
    JOIN public.enrollments e ON e.course_id = m.course_id
    WHERE e.user_id = _user_id
      AND lr.file_url = _file_url
  );
$$;
