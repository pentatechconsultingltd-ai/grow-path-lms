-- Allow admins to upload, update, and delete course content in storage
CREATE POLICY "Admins can upload course content"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'course-content' AND public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update course content"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'course-content' AND public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete course content"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'course-content' AND public.has_role(auth.uid(), 'admin'::app_role));

-- Also allow instructors to delete their course content (was missing)
CREATE POLICY "Instructors can delete course content"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'course-content' AND public.has_role(auth.uid(), 'instructor'::app_role));