-- Allow instructors to create their own invitations
CREATE POLICY "Instructors can create invitations"
ON public.student_invitations
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'instructor'::app_role)
  AND auth.uid() = invited_by
);

-- Allow instructors to view their own invitations
CREATE POLICY "Instructors can view own invitations"
ON public.student_invitations
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'instructor'::app_role)
  AND invited_by = auth.uid()
);

-- Allow instructors to update (resend/revoke) their own invitations
CREATE POLICY "Instructors can update own invitations"
ON public.student_invitations
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'instructor'::app_role)
  AND invited_by = auth.uid()
);