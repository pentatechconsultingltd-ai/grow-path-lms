-- Create invitation status enum
CREATE TYPE public.invitation_status AS ENUM ('pending', 'accepted', 'expired', 'revoked');

-- Create student_invitations table
CREATE TABLE public.student_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  full_name text NOT NULL,
  token text NOT NULL UNIQUE,
  institution_id uuid REFERENCES public.institutions(id) ON DELETE SET NULL,
  course_ids uuid[] NOT NULL DEFAULT '{}',
  status public.invitation_status NOT NULL DEFAULT 'pending',
  invited_by uuid NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at timestamptz,
  accepted_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_student_invitations_token ON public.student_invitations(token);
CREATE INDEX idx_student_invitations_email ON public.student_invitations(email);
CREATE INDEX idx_student_invitations_status ON public.student_invitations(status);

-- Enable RLS
ALTER TABLE public.student_invitations ENABLE ROW LEVEL SECURITY;

-- Admins can manage all invitations
CREATE POLICY "Admins can view all invitations"
  ON public.student_invitations FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can create invitations"
  ON public.student_invitations FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND auth.uid() = invited_by);

CREATE POLICY "Admins can update invitations"
  ON public.student_invitations FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete invitations"
  ON public.student_invitations FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_student_invitations_updated_at
  BEFORE UPDATE ON public.student_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to validate invitation token (callable publicly via edge function)
CREATE OR REPLACE FUNCTION public.get_invitation_by_token(_token text)
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  institution_id uuid,
  course_ids uuid[],
  status public.invitation_status,
  expires_at timestamptz
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, email, full_name, institution_id, course_ids, status, expires_at
  FROM public.student_invitations
  WHERE token = _token
  LIMIT 1;
$$;