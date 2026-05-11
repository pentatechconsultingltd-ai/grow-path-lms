CREATE POLICY "Instructors can enroll students in their courses"
ON public.enrollments
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = enrollments.course_id
      AND (c.instructor_id = auth.uid() OR c.created_by = auth.uid())
  )
);