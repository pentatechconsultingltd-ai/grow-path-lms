-- Allow instructors to add members
CREATE POLICY "Instructors can add members"
ON public.institution_members
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'instructor'::app_role));

-- Allow instructors to remove members
CREATE POLICY "Instructors can remove members"
ON public.institution_members
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'instructor'::app_role));

-- Allow instructors to assign courses to institutions
CREATE POLICY "Instructors can assign institution courses"
ON public.institution_courses
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'instructor'::app_role));

CREATE POLICY "Instructors can remove institution courses"
ON public.institution_courses
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'instructor'::app_role));