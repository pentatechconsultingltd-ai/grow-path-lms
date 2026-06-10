-- Replace overly permissive WITH CHECK (true) on instructor_applications
DROP POLICY IF EXISTS "Anyone can submit instructor application" ON public.instructor_applications;

CREATE POLICY "Anyone can submit instructor application"
ON public.instructor_applications
FOR INSERT
TO anon, authenticated
WITH CHECK (
  status = 'pending'
  AND reviewed_by IS NULL
  AND reviewed_at IS NULL
  AND review_note IS NULL
  AND (created_user_id IS NULL OR created_user_id = auth.uid())
);

-- Allow applicants to read their own application status
CREATE POLICY "Applicants can view their own application"
ON public.instructor_applications
FOR SELECT
TO authenticated
USING (created_user_id IS NOT NULL AND created_user_id = auth.uid());